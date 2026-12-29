package com.turismoelpuente.client;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ClientRepository extends JpaRepository<ClientEntity, Long> {
    Optional<ClientEntity> findByTaxIdIgnoreCase(String taxId);

    @Query("""
            select c from ClientEntity c
            where :search = ''
               or lower(c.name) like concat('%', :search, '%')
               or lower(coalesce(c.contactName, '')) like concat('%', :search, '%')
               or lower(coalesce(c.email, '')) like concat('%', :search, '%')
               or lower(coalesce(c.phone, '')) like concat('%', :search, '%')
               or lower(coalesce(c.taxId, '')) like concat('%', :search, '%')
            order by c.active desc, lower(c.name) asc
            """)
    List<ClientEntity> search(@Param("search") String search);
}
