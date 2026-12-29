package com.turismoelpuente.quote;

import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface QuoteRepository extends JpaRepository<QuoteEntity, Long> {
    @Query("select q from QuoteEntity q join fetch q.client c where (:id is not null and q.id = :id) or (:term = '' or lower(c.name) like concat('%', :term, '%') or lower(q.serviceType) like concat('%', :term, '%') or lower(q.origin) like concat('%', :term, '%') or lower(q.destination) like concat('%', :term, '%')) order by q.createdAt desc, q.id desc")
    List<QuoteEntity> search(@Param("term") String term, @Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select q from QuoteEntity q join fetch q.client where q.id = :id")
    Optional<QuoteEntity> findByIdForUpdate(@Param("id") Long id);
}
