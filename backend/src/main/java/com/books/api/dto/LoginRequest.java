package com.books.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// identifier: البريد الإلكتروني، أو "admin" لحساب المسؤول الأول.
public class LoginRequest {

    @NotBlank(message = "identifier is required")
    @Size(max = 254, message = "identifier must be at most 254 characters")
    private String identifier;

    @NotBlank(message = "password is required")
    @Size(max = 128, message = "password must be at most 128 characters")
    private String password;

    public String getIdentifier() { return identifier; }
    public void setIdentifier(String identifier) { this.identifier = identifier; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
}
