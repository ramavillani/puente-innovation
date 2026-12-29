package com.turismoelpuente.service;

import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ServiceRepository extends JpaRepository<ServiceEntity, Long> {
    @Query("select s from ServiceEntity s join fetch s.client c where s.startsAt >= :from and s.startsAt < :until and (:status is null or s.status = :status) and (:term = '' or lower(c.name) like concat('%', :term, '%') or lower(s.serviceType) like concat('%', :term, '%') or lower(s.origin) like concat('%', :term, '%') or lower(s.destination) like concat('%', :term, '%')) order by s.startsAt, s.id")
    List<ServiceEntity> search(@Param("from") LocalDateTime from, @Param("until") LocalDateTime until,
                               @Param("term") String term, @Param("status") ServiceStatus status);
}
