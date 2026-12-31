package com.turismoelpuente.settlement;

import java.time.LocalDate;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DriverPayRateRepository extends JpaRepository<DriverPayRateEntity, Long> {
    Optional<DriverPayRateEntity> findTopByDriver_IdAndEffectiveFromLessThanEqualOrderByEffectiveFromDesc(Long driverId, LocalDate date);
    Optional<DriverPayRateEntity> findByDriver_IdAndEffectiveFrom(Long driverId, LocalDate date);
}
