package com.rc.runlog.service;

import com.rc.runlog.dto.UserRequest;
import com.rc.runlog.dto.UserRespone;
import com.rc.runlog.repository.UserRepository;
import com.rc.runlog.model.User;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
public class UserService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder){
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }
    public UserRespone createUser(UserRequest request){
        String username = request.getUsername().trim().toLowerCase(Locale.ROOT);
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
        if(userRepository.existsByUsername(username)){
            throw new IllegalArgumentException("Username already exists");
        }
        if(userRepository.existsByEmail(email)){
            throw new IllegalArgumentException("Email already exists");
        }

        User user = new User();

        user.setUsername(username);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));

        User savedUser = userRepository.save(user);
        return new UserRespone(
                savedUser.getId().toString(),
                savedUser.getUsername(),
                savedUser.getEmail()
        );
    }
}

