package com.rc.runlog.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Getter
@AllArgsConstructor
@NoArgsConstructor
public class RunResponse {
    private String id;
    private LocalDate date;
    private double distance;
    private double duration;
    private double pace;
    private String notes;
    private String source;
    private String route;

}
