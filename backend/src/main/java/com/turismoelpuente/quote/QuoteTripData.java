package com.turismoelpuente.quote;

import java.time.LocalDateTime;

public record QuoteTripData(LocalDateTime startsAt, LocalDateTime endsAt, String origin, String destination) {}
