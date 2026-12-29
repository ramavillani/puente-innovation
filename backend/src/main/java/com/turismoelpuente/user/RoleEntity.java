package com.turismoelpuente.user;

import com.turismoelpuente.security.RoleName;
import jakarta.persistence.*;

@Entity
@Table(name = "roles")
public class RoleEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Enumerated(EnumType.STRING) @Column(nullable = false, unique = true, length = 32) private RoleName name;
    protected RoleEntity() {}
    public RoleEntity(RoleName name) { this.name = name; }
    public Long getId() { return id; }
    public RoleName getName() { return name; }
}
