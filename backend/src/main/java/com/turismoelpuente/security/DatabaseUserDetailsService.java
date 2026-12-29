package com.turismoelpuente.security;

import com.turismoelpuente.user.UserRepository;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class DatabaseUserDetailsService implements UserDetailsService {
    private final UserRepository users;
    public DatabaseUserDetailsService(UserRepository users) { this.users = users; }
    @Override public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        var user = users.findByEmailIgnoreCase(email).orElseThrow(() -> new UsernameNotFoundException("Credenciales inválidas"));
        return User.withUsername(user.getEmail()).password(user.getPasswordHash()).disabled(!user.isEnabled())
                .authorities(user.getRoles().stream().map(role -> "ROLE_" + role.getName().name()).toArray(String[]::new)).build();
    }
}
