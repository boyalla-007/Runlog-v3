package com.rc.runlog.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@NoArgsConstructor
@Getter
@Setter
public class UserRequest {
    @NotBlank(message="UserName is required")
    @Size(min=3,max=30,message="Username must be between 3 and 30 characters")
    private String username;
    @NotBlank(message="Email is required")
    @Email(message = "Invalid email address")
    private String email;
    @NotBlank(message="Password is required")
    @Size(min=8,message = "Password must contain atleast 8 characters")
    private String password;
}
