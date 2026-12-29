package com.turismoelpuente.user;

import com.turismoelpuente.security.RoleName;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class BootstrapAdmin implements ApplicationRunner {
    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder encoder;
    @Value("${app.bootstrap-admin.email:}") private String email;
    @Value("${app.bootstrap-admin.password:}") private String password;
    @Value("${app.bootstrap-admin.full-name:Administrador}") private String fullName;
    public BootstrapAdmin(UserRepository users, RoleRepository roles, PasswordEncoder encoder) { this.users = users; this.roles = roles; this.encoder = encoder; }
    @Override @Transactional public void run(ApplicationArguments args) {
        if (email.isBlank() && password.isBlank()) return;
        if (email.isBlank() || password.isBlank()) throw new IllegalStateException("Para crear el administrador inicial se requieren BOOTSTRAP_ADMIN_EMAIL y BOOTSTRAP_ADMIN_PASSWORD");
        if (password.length() < 12) throw new IllegalStateException("BOOTSTRAP_ADMIN_PASSWORD debe tener al menos 12 caracteres");
        if (!users.existsByEmailIgnoreCase(email)) {
            RoleEntity admin = roles.findByName(RoleName.ADMIN).orElseThrow(() -> new IllegalStateException("No existe el rol ADMIN"));
            users.save(new UserEntity(email.trim().toLowerCase(), encoder.encode(password), fullName.trim(), Set.of(admin)));
        }
    }
}
