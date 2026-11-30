package com.dailydairy.model;

import jakarta.persistence.*;

@Entity
@Table(name = "advance_records")
public class AdvanceRecord {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long centerId;

    @Column(nullable = false)
    private Integer farmerCode;

    private String farmerName;
    private String date;
    private String type;
    private String note;
    private double amount;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getCenterId() { return centerId; }
    public void setCenterId(Long centerId) { this.centerId = centerId; }
    public Integer getFarmerCode() { return farmerCode; }
    public void setFarmerCode(Integer farmerCode) { this.farmerCode = farmerCode; }
    public String getFarmerName() { return farmerName; }
    public void setFarmerName(String farmerName) { this.farmerName = farmerName; }
    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public double getAmount() { return amount; }
    public void setAmount(double amount) { this.amount = amount; }
}
