package com.dailydairy.controller;

import com.dailydairy.model.CenterUser;
import com.dailydairy.repository.CenterUserRepository;
import com.dailydairy.security.JwtUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
public class AuthController {

    private final CenterUserRepository userRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    @Value("${app.admin.key}")
    private String adminSecretKey;

    public AuthController(CenterUserRepository userRepo, PasswordEncoder passwordEncoder, JwtUtil jwtUtil) {
        this.userRepo = userRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }

    @PostMapping("/api/auth/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> req) {
        String email = req.get("email").trim().toLowerCase();
        if (userRepo.findByEmail(email).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email already registered"));
        }
        CenterUser user = new CenterUser();
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(req.get("password")));
        user.setCenterName(req.getOrDefault("centerName", "Sri Venkateswara Milk Center"));
        user.setVillage(req.getOrDefault("village", "Kavali"));
        user.setCenterPhone(req.getOrDefault("centerPhone", "9876543210"));
        user.setActive(true);
        user = userRepo.save(user);

        String token = jwtUtil.generateToken(user.getId(), user.getEmail());
        return ResponseEntity.ok(Map.of("token", token, "center", sanitizeUser(user)));
    }

    @PostMapping("/api/auth/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> req) {
        String email = req.get("email").trim().toLowerCase();
        Optional<CenterUser> opt = userRepo.findByEmail(email);
        if (opt.isEmpty() || !passwordEncoder.matches(req.get("password"), opt.get().getPassword())) {
            return ResponseEntity.status(401).body(Map.of("message", "Invalid email or password"));
        }
        CenterUser user = opt.get();
        if (!user.isActive()) {
            return ResponseEntity.status(403).body(Map.of("error", "ACCOUNT_LOCKED", "message", "Access paused by Admin. Please contact Developer."));
        }
        String token = jwtUtil.generateToken(user.getId(), user.getEmail());
        return ResponseEntity.ok(Map.of("token", token, "center", sanitizeUser(user)));
    }

    @GetMapping("/api/admin/centers")
    public ResponseEntity<?> listCenters(@RequestHeader("X-Admin-Key") String key) {
        if (!adminSecretKey.equals(key)) return ResponseEntity.status(403).body(Map.of("message", "Invalid Admin Key"));
        List<Map<String, Object>> list = userRepo.findAll().stream().map(this::sanitizeUser).toList();
        return ResponseEntity.ok(list);
    }

    @PostMapping("/api/admin/centers/{id}/toggle")
    public ResponseEntity<?> toggleCenter(@RequestHeader("X-Admin-Key") String key, @PathVariable Long id) {
        if (!adminSecretKey.equals(key)) return ResponseEntity.status(403).body(Map.of("message", "Invalid Admin Key"));
        CenterUser user = userRepo.findById(id).orElseThrow();
        user.setActive(!user.isActive());
        userRepo.save(user);
        return ResponseEntity.ok(sanitizeUser(user));
    }

    private Map<String, Object> sanitizeUser(CenterUser u) {
        return Map.of(
            "id", u.getId(),
            "email", u.getEmail(),
            "centerName", u.getCenterName(),
            "village", u.getVillage(),
            "centerPhone", u.getCenterPhone(),
            "buffaloRate", u.getBuffaloRate(),
            "cowRate", u.getCowRate(),
            "fatMultiplier", u.getFatMultiplier(),
            "rateMode", u.getRateMode(),
            "active", u.isActive()
        );
    }
}
