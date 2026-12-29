package com.turismoelpuente.user;

import com.turismoelpuente.security.RoleName;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoleRepository extends JpaRepository<RoleEntity, Long> { Optional<RoleEntity> findByName(RoleName name); }
