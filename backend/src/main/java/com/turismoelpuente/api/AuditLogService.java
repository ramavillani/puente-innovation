package com.turismoelpuente.api;

import com.turismoelpuente.user.UserRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class AuditLogService {
    private final JdbcTemplate jdbc;
    private final UserRepository users;
    public AuditLogService(JdbcTemplate jdbc, UserRepository users) { this.jdbc = jdbc; this.users = users; }
    public void record(String actorEmail, String action, String entityType, Long entityId) {
        Long actorId = users.findByEmailIgnoreCase(actorEmail).orElseThrow().getId();
        jdbc.update("insert into audit_logs(actor_user_id, action, entity_type, entity_id) values (?, ?, ?, ?)",
                actorId, action, entityType, entityId.toString());
    }
}
