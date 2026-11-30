package com.dailydairy.model;

import jakarta.persistence.*;

@Entity
@Table(name = "milk_collections")
public class MilkCollection {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long centerId;

    @Column(nullable = false)
    private Integer farmerCode;

    private String farmerName;
    private String farmerPhone;
    private String phoneType;
    private String milkType;

    @Column(nullable = false)
    private String date;

    @Column(nullable = false)
    private String shift;

    private double liters;
    private double fat;
    private double snf;
    private double rate;
    private double amount;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getCenterId() { return centerId; }
    public void setCenterId(Long centerId) { this.centerId = centerId; }
    public Integer getFarmerCode() { return farmerCode; }
    public void setFarmerCode(Integer farmerCode) { this.farmerCode = farmerCode; }
    public String getFarmerName() { return farmerName; }
    public void setFarmerName(String farmerName) { this.farmerName = farmerName; }
    public String getFarmerPhone() { return farmerPhone; }
    public void setFarmerPhone(String farmerPhone) { this.farmerPhone = farmerPhone; }
    public String getPhoneType() { return phoneType; }
    public void setPhoneType(String phoneType) { this.phoneType = phoneType; }
    public String getMilkType() { return milkType; }
    public void setMilkType(String milkType) { this.milkType = milkType; }
    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }
    public String getShift() { return shift; }
    public void setShift(String shift) { this.shift = shift; }
    public double getLiters() { return liters; }
    public void setLiters(double liters) { this.liters = liters; }
    public double getFat() { return fat; }
    public void setFat(double fat) { this.fat = fat; }
    public double getSnf() { return snf; }
    public void setSnf(double snf) { this.snf = snf; }
    public double getRate() { return rate; }
    public void setRate(double rate) { this.rate = rate; }
    public double getAmount() { return amount; }
    public void setAmount(double amount) { this.amount = amount; }
}
