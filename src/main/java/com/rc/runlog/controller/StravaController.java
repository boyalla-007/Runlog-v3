package com.rc.runlog.controller;

import com.rc.runlog.model.Run;
import com.rc.runlog.repository.UserRepository;
import org.bson.types.ObjectId;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import java.security.*;
import java.time.*;
import java.util.*;
import javax.crypto.*;
import javax.crypto.spec.*;
import static java.nio.charset.StandardCharsets.UTF_8;

@RestController
@RequestMapping("/strava")
public class StravaController {
    record Link(String id,String refresh,String access,long expires,long athlete) {}
    record Challenge(String value,Instant expires) {}
    record Grant(String code,String state) {}
    private final Map<String,Challenge> pending = new java.util.concurrent.ConcurrentHashMap<>();
    private final MongoTemplate db;
    private final UserRepository users;
    private final RestClient client;
    private final String clientId=System.getenv("STRAVA_CLIENT_ID"), secret=System.getenv("STRAVA_CLIENT_SECRET"),
        callback=System.getenv("STRAVA_REDIRECT_URI"), key=System.getenv("STRAVA_TOKEN_KEY");
    public StravaController(MongoTemplate db,UserRepository users){
        this.db=db;
        this.users=users;
        var factory=new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(15));
        client=RestClient.builder().baseUrl("https://www.strava.com").requestFactory(factory).build();
    }
    private String owner(Principal p){return users.findByUsername(p.getName()).orElseThrow().getId().toHexString();}
    private boolean configured(){
        return clientId!=null && secret!=null && callback!=null && key!=null && key.getBytes(UTF_8).length==32;
    }
    @GetMapping
    public Map<String,?> status(Principal p){
        return Map.of("configured",configured(),"linked",db.findById(owner(p),Link.class)!=null);
    }
    @PostMapping("/start")
    public Map<String,String> start(Principal p){
        if(!configured()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        var state=UUID.randomUUID().toString();
        pending.put(owner(p),new Challenge(state,Instant.now().plusSeconds(600)));
        return Map.of("url","https://www.strava.com/oauth/authorize?client_id="+clientId+
            "&response_type=code&scope=activity:read&state="+state+"&redirect_uri="+java.net.URLEncoder.encode(callback,UTF_8));
    }
    private String protect(String id,String value,boolean encrypt) throws GeneralSecurityException {
        var cipher=Cipher.getInstance("AES/GCM/NoPadding");
        var bytes=encrypt?value.getBytes(UTF_8):Base64.getDecoder().decode(value);
        byte[] iv=Arrays.copyOf(bytes,12);
        if(encrypt) new SecureRandom().nextBytes(iv);
        cipher.init(encrypt?Cipher.ENCRYPT_MODE:Cipher.DECRYPT_MODE,new SecretKeySpec(key.getBytes(UTF_8),"AES"),new GCMParameterSpec(128,iv));
        cipher.updateAAD(id.getBytes(UTF_8));
        if(!encrypt)return new String(cipher.doFinal(bytes,12,bytes.length-12),UTF_8);
        byte[] out=cipher.doFinal(bytes);
        return Base64.getEncoder().encodeToString(java.nio.ByteBuffer.allocate(12+out.length).put(iv).put(out).array());
    }
    private Link exchange(String id,String code,Link previous) throws GeneralSecurityException {
        boolean refresh=previous!=null;
        var form = new org.springframework.util.LinkedMultiValueMap<String,String>();
        form.add("client_id",clientId);
        form.add("client_secret",secret);
        form.add("grant_type",refresh?"refresh_token":"authorization_code");
        form.add(refresh?"refresh_token":"code",code);
        var data=client.post().uri("/oauth/token").body(form).retrieve().body(Map.class);
        long athlete=refresh?previous.athlete():((Number)((Map<?,?>)data.get("athlete")).get("id")).longValue();
        return db.save(new Link(id,protect(id,(String)data.get("refresh_token"),true),
            protect(id,(String)data.get("access_token"),true),((Number)data.get("expires_at")).longValue(),athlete));
    }
    @PostMapping("/finish")
    public void finish(Principal p,@RequestBody Grant grant) throws GeneralSecurityException {
        String id=owner(p);
        Challenge c=pending.remove(id);
        if(c==null||!c.value().equals(grant.state())||Instant.now().isAfter(c.expires()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        exchange(id,grant.code(),null);
    }
    @DeleteMapping
    public void forget(Principal p){
        db.remove(Query.query(Criteria.where("_id").is(new ObjectId(owner(p)))),Link.class);
    }
    @PostMapping("/sync")
    public synchronized Map<String,Integer> sync(Principal p,@RequestParam(defaultValue="1") int page) throws GeneralSecurityException {
        String id=owner(p);
        Link link=db.findById(id,Link.class);
        if(link==null||page<1) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        if(link.expires()<Instant.now().getEpochSecond()+120)
            link=exchange(id,protect(id,link.refresh(),false),link);
        String token=protect(id,link.access(),false);
        List<?> activities=client.get().uri("/api/v3/athlete/activities?per_page=100&page={page}",page)
            .headers(h->h.setBearerAuth(token)).retrieve().body(List.class);
        int count=0;
        for(Object item:activities){
            Map<?,?> a=(Map<?,?>)item;
            if(!"Run".equals(a.get("type")))continue;
            double km=((Number)a.get("distance")).doubleValue()/1000, minutes=((Number)a.get("moving_time")).doubleValue()/60;
            if(km<=0||minutes<=0)continue;
            String source="Strava/"+link.athlete()+"/"+a.get("id");
            var query=Query.query(Criteria.where("userId").is(new ObjectId(id)).and("source").is(source));
            var update=new Update().setOnInsert("date",LocalDate.parse(a.get("start_date_local").toString().substring(0,10)))
              .setOnInsert("distance",km).setOnInsert("duration",minutes).setOnInsert("pace",minutes/km)
              .setOnInsert("notes",a.get("name"));
            if(db.upsert(query,update,Run.class).getUpsertedId()!=null)count++;
        }
        return Map.of("added",count,"next",activities.size()==100?page+1:0);
    }
}
