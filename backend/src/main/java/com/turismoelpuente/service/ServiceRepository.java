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

    @Query("select s from ServiceEntity s join fetch s.client c left join fetch s.assignedVehicle left join fetch s.assignedDriver where s.assignedVehicle.id = :vehicleId order by s.startsAt desc, s.id desc")
    List<ServiceEntity> historyForVehicle(@Param("vehicleId") Long vehicleId);

    @Query("select s from ServiceEntity s join fetch s.client c left join fetch s.assignedVehicle left join fetch s.assignedDriver where s.assignedDriver.id = :driverId order by s.startsAt desc, s.id desc")
    List<ServiceEntity> historyForDriver(@Param("driverId") Long driverId);

    @Query("select s from ServiceEntity s join fetch s.client c left join fetch s.assignedVehicle v where s.assignedDriver.id = :driverId and s.startsAt >= :from and s.startsAt < :until order by s.startsAt, s.id")
    List<ServiceEntity> driverPortalServices(@Param("driverId") Long driverId, @Param("from") LocalDateTime from,
                                             @Param("until") LocalDateTime until);

    @Query("select s from ServiceEntity s where s.assignedDriver.id = :driverId and s.status = com.turismoelpuente.service.ServiceStatus.FINALIZADO and s.actualStartsAt is not null and s.actualEndsAt is not null and s.actualStartsAt < :monthEnd and s.actualEndsAt > :monthStart")
    List<ServiceEntity> completedActualServicesForDriver(@Param("driverId") Long driverId,
                                                         @Param("monthStart") LocalDateTime monthStart,
                                                         @Param("monthEnd") LocalDateTime monthEnd);

    @Query("select (count(s) > 0) from ServiceEntity s where s.id <> :excludeId and s.assignedVehicle.id = :vehicleId and s.status not in (com.turismoelpuente.service.ServiceStatus.CANCELADO, com.turismoelpuente.service.ServiceStatus.FINALIZADO) and s.startsAt < :endsAt and s.endsAt > :startsAt")
    boolean hasVehicleOverlap(@Param("vehicleId") Long vehicleId, @Param("excludeId") Long excludeId,
                              @Param("startsAt") LocalDateTime startsAt, @Param("endsAt") LocalDateTime endsAt);

    @Query("select (count(s) > 0) from ServiceEntity s where s.id <> :excludeId and s.assignedDriver.id = :driverId and s.status not in (com.turismoelpuente.service.ServiceStatus.CANCELADO, com.turismoelpuente.service.ServiceStatus.FINALIZADO) and s.startsAt < :endsAt and s.endsAt > :startsAt")
    boolean hasDriverOverlap(@Param("driverId") Long driverId, @Param("excludeId") Long excludeId,
                             @Param("startsAt") LocalDateTime startsAt, @Param("endsAt") LocalDateTime endsAt);
}
