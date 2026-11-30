package com.dailydairy.model;

import jakarta.persistence.*;

@Entity
@Table(name = "can_dispatches")
public class CanDispatch {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long centerId;

    private String date;
    private String shift;
    private String driverName;
    private int totalCans;
    private double totalLiters;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getCenterId() { return centerId; }
    public void setCenterId(Long centerId) { this.centerId = centerId; }
    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }
    public String getShift() { return shift; }
    public void setShift(String shift) { this.shift = shift; }
    public String getDriverName() { return driverName; }
    public void setDriverName(String driverName) { this.driverName = driverName; }
    public int getTotalCans() { return totalCans; }
    public void setTotalCans(int totalCans) { this.totalCans = totalCans; }
    public double getTotalLiters() { return totalLiters; }
    public void setTotalLiters(double totalLiters) { this.totalLiters = totalLiters; }
}
