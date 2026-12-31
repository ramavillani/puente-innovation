package com.turismoelpuente.driver;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DriverRepository extends JpaRepository<DriverEntity, Long> {
    @Query("select d from DriverEntity d where :term = '' or lower(d.fullName) like concat('%', :term, '%') or lower(d.dni) like concat('%', :term, '%') or lower(coalesce(d.phone, '')) like concat('%', :term, '%') or lower(coalesce(d.licenseNumber, '')) like concat('%', :term, '%') order by d.fullName")
    List<DriverEntity> search(@Param("term") String term);
    Optional<DriverEntity> findByDniIgnoreCase(String dni);
    Optional<DriverEntity> findByEmailIgnoreCase(String email);
    Optional<DriverEntity> findByPortalUser_EmailIgnoreCase(String email);
}
