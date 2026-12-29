package com.turismoelpuente.fleet;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface VehicleRepository extends JpaRepository<VehicleEntity, Long> {
    @Query("select v from VehicleEntity v where :term = '' or lower(v.registration) like concat('%', :term, '%') or lower(v.unitType) like concat('%', :term, '%') or lower(coalesce(v.brand, '')) like concat('%', :term, '%') or lower(coalesce(v.model, '')) like concat('%', :term, '%') order by v.unitType, v.registration")
    List<VehicleEntity> search(@Param("term") String term);
    Optional<VehicleEntity> findByRegistrationIgnoreCase(String registration);
}
