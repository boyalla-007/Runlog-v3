package com.rc.runlog.service;

import com.rc.runlog.repository.UserRepository;
import com.rc.runlog.model.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
public class CustomUserDetailsService implements UserDetailsService
{
    private final UserRepository userRepository;
    public CustomUserDetailsService(UserRepository userRepository){
        this.userRepository = userRepository;
    }
    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException{
        String normalisedUsername = username.trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findByUsername(normalisedUsername)
                .orElseThrow(() -> new UsernameNotFoundException("User Not Found!"));
        return org.springframework.security.core.userdetails.User
                .builder()
                .username(user.getUsername())
                .password((user.getPassword()))
                .roles("USER")
                .build();
    }
}
