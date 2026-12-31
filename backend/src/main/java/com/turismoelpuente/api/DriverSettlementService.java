package com.turismoelpuente.api;

import com.turismoelpuente.driver.DriverEntity;
import com.turismoelpuente.driver.DriverRepository;
import com.turismoelpuente.service.ServiceEntity;
import com.turismoelpuente.service.ServiceRepository;
import com.turismoelpuente.settlement.DriverMonthlySettlementEntity;
import com.turismoelpuente.settlement.DriverMonthlySettlementRepository;
import com.turismoelpuente.settlement.DriverPayRateEntity;
import com.turismoelpuente.settlement.DriverPayRateRepository;
import com.turismoelpuente.settlement.SettlementStatus;
import com.turismoelpuente.user.UserEntity;
import com.turismoelpuente.user.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import static com.turismoelpuente.api.DriverSettlementDtos.*;

@Service
@Transactional
public class DriverSettlementService {
    private final DriverRepository drivers;
    private final DriverPayRateRepository rates;
    private final DriverMonthlySettlementRepository settlements;
    private final ServiceRepository services;
    private final UserRepository users;
    private final AuditLogService audit;

    public DriverSettlementService(DriverRepository drivers, DriverPayRateRepository rates,
                                   DriverMonthlySettlementRepository settlements, ServiceRepository services,
                                   UserRepository users, AuditLogService audit) {
        this.drivers = drivers; this.rates = rates; this.settlements = settlements; this.services = services;
        this.users = users; this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<SettlementResponse> list(String monthValue) {
        YearMonth month = parseMonth(monthValue);
        LocalDate monthStart = month.atDay(1);
        List<SettlementResponse> result = new ArrayList<>();
        for (DriverEntity driver : drivers.findAll(Sort.by("fullName"))) {
            DriverMonthlySettlementEntity saved = settlements.findByDriver_IdAndMonthStart(driver.getId(), monthStart).orElse(null);
            DriverPayRateEntity rate = rates.findTopByDriver_IdAndEffectiveFromLessThanEqualOrderByEffectiveFromDesc(driver.getId(), monthStart).orElse(null);
            if (saved != null) result.add(response(saved, rate == null ? null : rate.getEffectiveFrom()));
            else {
                WorkSummary work = workFor(driver.getId(), month);
                BigDecimal hourly = rate == null ? null : rate.getHourlyRate();
                BigDecimal fixed = rate == null ? null : rate.getMonthlyFixedAmount();
                String currency = rate == null ? "ARS" : rate.getCurrency();
                BigDecimal hourlySubtotal = rate == null ? null : work.hours().multiply(hourly).setScale(2, RoundingMode.HALF_UP);
                BigDecimal total = rate == null ? null : hourlySubtotal.add(fixed).setScale(2, RoundingMode.HALF_UP);
                result.add(new SettlementResponse(null, driver.getId(), driver.getFullName(), driver.getDni(), monthStart,
                        rate == null ? null : rate.getEffectiveFrom(), hourly, fixed, work.hours(), hourlySubtotal, total,
                        currency, work.serviceCount(), null, null, null, rate != null));
            }
        }
        return result;
    }

    public void saveRate(long driverId, RateRequest request, String actorEmail) {
        DriverEntity driver = drivers.findById(driverId).orElseThrow(() -> new EntityNotFoundException("Conductor no encontrado"));
        if (request.effectiveFrom().getDayOfMonth() != 1) throw new IllegalArgumentException("La tarifa debe comenzar el primer día de un mes");
        String currency = request.currency().strip().toUpperCase(Locale.ROOT);
        UserEntity actor = actor(actorEmail);
        DriverPayRateEntity rate = rates.findByDriver_IdAndEffectiveFrom(driverId, request.effectiveFrom()).orElse(null);
        if (rate == null) rates.save(new DriverPayRateEntity(driver, request.effectiveFrom(), request.hourlyRate(), request.monthlyFixedAmount(), currency, actor));
        else rate.update(request.hourlyRate(), request.monthlyFixedAmount(), currency);
        audit.record(actorEmail, "RATE_CONFIGURED", "DRIVER_PAY_RATE", driverId);
    }

    public SettlementResponse calculate(long driverId, String monthValue, String actorEmail) {
        DriverEntity driver = drivers.findById(driverId).orElseThrow(() -> new EntityNotFoundException("Conductor no encontrado"));
        YearMonth month = parseMonth(monthValue);
        LocalDate monthStart = month.atDay(1);
        DriverPayRateEntity rate = rates.findTopByDriver_IdAndEffectiveFromLessThanEqualOrderByEffectiveFromDesc(driverId, monthStart)
                .orElseThrow(() -> new IllegalArgumentException("Configurá una tarifa vigente para este conductor y este mes antes de calcular"));
        WorkSummary work = workFor(driverId, month);
        BigDecimal hourlySubtotal = work.hours().multiply(rate.getHourlyRate()).setScale(2, RoundingMode.HALF_UP);
        BigDecimal total = hourlySubtotal.add(rate.getMonthlyFixedAmount()).setScale(2, RoundingMode.HALF_UP);
        UserEntity actor = actor(actorEmail);
        DriverMonthlySettlementEntity saved = settlements.findByDriver_IdAndMonthStart(driverId, monthStart).orElse(null);
        if (saved == null) {
            saved = settlements.save(new DriverMonthlySettlementEntity(driver, monthStart, rate.getHourlyRate(), rate.getMonthlyFixedAmount(),
                    work.hours(), hourlySubtotal, total, rate.getCurrency(), work.serviceCount(), actor));
            audit.record(actorEmail, "CALCULATED", "DRIVER_SETTLEMENT", saved.getId());
        } else {
            saved.recalculate(rate.getHourlyRate(), rate.getMonthlyFixedAmount(), work.hours(), hourlySubtotal, total,
                    rate.getCurrency(), work.serviceCount(), actor);
            audit.record(actorEmail, "RECALCULATED", "DRIVER_SETTLEMENT", saved.getId());
        }
        return response(saved, rate.getEffectiveFrom());
    }

    public SettlementResponse setStatus(long id, SettlementStatus status, String actorEmail) {
        DriverMonthlySettlementEntity settlement = settlements.findById(id).orElseThrow(() -> new EntityNotFoundException("Liquidación no encontrada"));
        settlement.setStatus(status, actor(actorEmail));
        String action = switch (status) {
            case BORRADOR -> "REOPENED";
            case APROBADA -> "APPROVED";
            case PAGADA -> "PAID";
        };
        audit.record(actorEmail, action, "DRIVER_SETTLEMENT", id);
        DriverPayRateEntity rate = rates.findTopByDriver_IdAndEffectiveFromLessThanEqualOrderByEffectiveFromDesc(
                settlement.getDriver().getId(), settlement.getMonthStart()).orElse(null);
        return response(settlement, rate == null ? null : rate.getEffectiveFrom());
    }

    private WorkSummary workFor(long driverId, YearMonth month) {
        LocalDateTime monthStart = month.atDay(1).atStartOfDay();
        LocalDateTime monthEnd = month.plusMonths(1).atDay(1).atStartOfDay();
        BigDecimal payableHours = BigDecimal.ZERO; int serviceCount = 0;
        for (ServiceEntity service : services.completedActualServicesForDriver(driverId, monthStart, monthEnd)) {
            LocalDateTime start = service.getActualStartsAt().isBefore(monthStart) ? monthStart : service.getActualStartsAt();
            LocalDateTime end = service.getActualEndsAt().isAfter(monthEnd) ? monthEnd : service.getActualEndsAt();
            long seconds = Math.max(0, Duration.between(start, end).getSeconds());
            if (seconds > 0) {
                // La fracción se redondea por viaje, no después de sumar la jornada.
                long roundedTripHours = (seconds + 3599) / 3600;
                payableHours = payableHours.add(BigDecimal.valueOf(roundedTripHours));
                serviceCount++;
            }
        }
        return new WorkSummary(payableHours, serviceCount);
    }

    private static SettlementResponse response(DriverMonthlySettlementEntity settlement, LocalDate rateEffectiveFrom) {
        return new SettlementResponse(settlement.getId(), settlement.getDriver().getId(), settlement.getDriver().getFullName(),
                settlement.getDriver().getDni(), settlement.getMonthStart(), rateEffectiveFrom, settlement.getHourlyRate(),
                settlement.getMonthlyFixedAmount(), settlement.getWorkedHours(), settlement.getHourlySubtotal(),
                settlement.getTotalAmount(), settlement.getCurrency(), settlement.getServiceCount(), settlement.getStatus(),
                settlement.getApprovedAt(), settlement.getPaidAt(), true);
    }
    private static YearMonth parseMonth(String value) {
        try { return YearMonth.parse(value); } catch (RuntimeException exception) { throw new IllegalArgumentException("El mes debe tener formato AAAA-MM"); }
    }
    private UserEntity actor(String email) { return users.findByEmailIgnoreCase(email).orElseThrow(); }
    private record WorkSummary(BigDecimal hours, int serviceCount) {}
}
