package com.dailydairy.model;

import jakarta.persistence.*;

@Entity
@Table(name = "center_users")
public class CenterUser {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String email;

    @Column(nullable = false)
    private String password;

    private String centerName = "Sri Venkateswara Milk Center";
    private String village = "Kavali";
    private String centerPhone = "9876543210";

    private double buffaloRate = 86.0;
    private double cowRate = 42.0;
    private double fatMultiplier = 14.5;
    private String rateMode = "DIRECT";

    private boolean active = true;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public String getCenterName() { return centerName; }
    public void setCenterName(String centerName) { this.centerName = centerName; }
    public String getVillage() { return village; }
    public void setVillage(String village) { this.village = village; }
    public String getCenterPhone() { return centerPhone; }
    public void setCenterPhone(String centerPhone) { this.centerPhone = centerPhone; }
    public double getBuffaloRate() { return buffaloRate; }
    public void setBuffaloRate(double buffaloRate) { this.buffaloRate = buffaloRate; }
    public double getCowRate() { return cowRate; }
    public void setCowRate(double cowRate) { this.cowRate = cowRate; }
    public double getFatMultiplier() { return fatMultiplier; }
    public void setFatMultiplier(double fatMultiplier) { this.fatMultiplier = fatMultiplier; }
    public String getRateMode() { return rateMode; }
    public void setRateMode(String rateMode) { this.rateMode = rateMode; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
