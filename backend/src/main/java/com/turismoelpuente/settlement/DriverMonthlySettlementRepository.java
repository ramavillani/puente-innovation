package com.turismoelpuente.settlement;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DriverMonthlySettlementRepository extends JpaRepository<DriverMonthlySettlementEntity, Long> {
    List<DriverMonthlySettlementEntity> findByMonthStart(LocalDate monthStart);
    Optional<DriverMonthlySettlementEntity> findByDriver_IdAndMonthStart(Long driverId, LocalDate monthStart);
}
