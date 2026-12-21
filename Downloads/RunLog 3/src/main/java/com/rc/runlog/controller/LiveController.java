package com.rc.runlog.controller;

import jakarta.websocket.*;
import jakarta.websocket.server.*;
import org.springframework.boot.web.servlet.ServletContextInitializer;
import org.springframework.context.annotation.Bean;
import org.springframework.web.bind.annotation.*;
import java.io.IOException;
import java.security.Principal;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/** Short-lived, single-use tickets keep JWTs out of websocket URLs and access logs. */
@RestController
public class LiveController {
    record Ticket(String user,long until) {}
    private final Map<String,Ticket> tickets=new ConcurrentHashMap<>();
    private final Map<Session,String> peers=new ConcurrentHashMap<>();

    @PostMapping("/live/ticket")
    public Map<String,String> ticket(Principal principal){
        long now=System.currentTimeMillis();
        tickets.values().removeIf(t->t.until()<now);
        String key=UUID.randomUUID().toString();
        tickets.put(key,new Ticket(principal.getName(),now+20000));
        return Map.of("key",key);
    }

    @Bean
    ServletContextInitializer registerLiveEndpoint(){
        return context->{
            var container=(ServerContainer)context.getAttribute(ServerContainer.class.getName());
            if(container==null)return;
            try{
                container.addEndpoint(ServerEndpointConfig.Builder.create(Channel.class,"/live/socket")
                    .configurator(new ServerEndpointConfig.Configurator(){
                        @Override public <T> T getEndpointInstance(Class<T> type){
                            return type.cast(new Channel());
                        }
                    }).build());
            }catch(DeploymentException e){throw new jakarta.servlet.ServletException(e);}
        };
    }

    public class Channel extends Endpoint {
        @Override public void onOpen(Session session,EndpointConfig config){
            session.setMaxTextMessageBufferSize(128);
            session.setMaxIdleTimeout(20000);
            session.addMessageHandler(String.class,(MessageHandler.Whole<String>) message->{
                String user=peers.get(session);
                if(user==null){
                    var t=tickets.remove(message);
                    if(t==null||t.until()<System.currentTimeMillis()){
                        try{session.close();}catch(IOException ignored){}
                        return;
                    }
                    peers.put(session,t.user());
                    session.setMaxIdleTimeout(300000);
                    return;
                }
                if(!message.matches("[0-9]{1,8},[0-9]{1,8},[01]|end"))return;
                peers.forEach((other,name)->{
                    if(other!=session && user.equals(name) && other.isOpen())
                        other.getAsyncRemote().sendText(message);
                });
            });
        }
        @Override public void onClose(Session session,CloseReason reason){peers.remove(session);}
        @Override public void onError(Session session,Throwable error){peers.remove(session);}
    }
}
