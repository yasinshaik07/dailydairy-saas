package com.dailydairy.model;

import jakarta.persistence.*;

@Entity
@Table(name = "farmers")
public class Farmer {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long centerId;

    @Column(nullable = false)
    private Integer farmerCode;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String phone;

    private String phoneType = "WHATSAPP";
    private String milkType = "BUFFALO";
    private Double customRate;
    private double advanceDue = 0.0;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getCenterId() { return centerId; }
    public void setCenterId(Long centerId) { this.centerId = centerId; }
    public Integer getFarmerCode() { return farmerCode; }
    public void setFarmerCode(Integer farmerCode) { this.farmerCode = farmerCode; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getPhoneType() { return phoneType; }
    public void setPhoneType(String phoneType) { this.phoneType = phoneType; }
    public String getMilkType() { return milkType; }
    public void setMilkType(String milkType) { this.milkType = milkType; }
    public Double getCustomRate() { return customRate; }
    public void setCustomRate(Double customRate) { this.customRate = customRate; }
    public double getAdvanceDue() { return advanceDue; }
    public void setAdvanceDue(double advanceDue) { this.advanceDue = advanceDue; }
}
