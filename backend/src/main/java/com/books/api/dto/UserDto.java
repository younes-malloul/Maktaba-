package com.books.api.dto;

import com.books.api.model.Role;
import com.books.api.model.User;

// ما يُعاد عن المستخدم في الردود: لا يحتوي أبداً على تجزئة كلمة السر.
public class UserDto {

    private Long id;
    private String email;
    private String name;
    private Role role;

    public UserDto() {}

    public UserDto(User user) {
        this.id = user.getId();
        this.email = user.getEmail();
        this.name = user.getName();
        this.role = user.getRole();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
}
