package com.dailydairy.controller;

import com.dailydairy.model.*;
import com.dailydairy.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dairy")
public class DairyController {

    private final CenterUserRepository userRepo;
    private final FarmerRepository farmerRepo;
    private final MilkCollectionRepository collectionRepo;
    private final AdvanceRecordRepository advanceRepo;
    private final CanDispatchRepository dispatchRepo;

    public DairyController(CenterUserRepository userRepo, FarmerRepository farmerRepo,
                           MilkCollectionRepository collectionRepo, AdvanceRecordRepository advanceRepo,
                           CanDispatchRepository dispatchRepo) {
        this.userRepo = userRepo;
        this.farmerRepo = farmerRepo;
        this.collectionRepo = collectionRepo;
        this.advanceRepo = advanceRepo;
        this.dispatchRepo = dispatchRepo;
    }

    private Long cid(Authentication auth) {
        return (Long) auth.getPrincipal();
    }

    @GetMapping("/profile")
    public ResponseEntity<?> getProfile(Authentication auth) {
        CenterUser u = userRepo.findById(cid(auth)).orElseThrow();
        u.setPassword("");
        return ResponseEntity.ok(u);
    }

    @PutMapping("/settings")
    public ResponseEntity<?> updateSettings(Authentication auth, @RequestBody CenterUser req) {
        CenterUser u = userRepo.findById(cid(auth)).orElseThrow();
        u.setCenterName(req.getCenterName());
        u.setVillage(req.getVillage());
        u.setCenterPhone(req.getCenterPhone());
        u.setBuffaloRate(req.getBuffaloRate());
        u.setCowRate(req.getCowRate());
        u.setFatMultiplier(req.getFatMultiplier());
        u.setRateMode(req.getRateMode());
        userRepo.save(u);
        u.setPassword("");
        return ResponseEntity.ok(u);
    }

    @GetMapping("/farmers")
    public List<Farmer> getFarmers(Authentication auth) {
        return farmerRepo.findByCenterIdOrderByFarmerCodeAsc(cid(auth));
    }

    @PostMapping("/farmers")
    public ResponseEntity<?> saveFarmer(Authentication auth, @RequestBody Farmer req) {
        Long centerId = cid(auth);
        Farmer f = (req.getId() != null)
                ? farmerRepo.findById(req.getId()).orElse(new Farmer())
                : farmerRepo.findByCenterIdAndFarmerCode(centerId, req.getFarmerCode()).orElse(new Farmer());
        f.setCenterId(centerId);
        f.setFarmerCode(req.getFarmerCode());
        f.setName(req.getName());
        f.setPhone(req.getPhone());
        f.setPhoneType(req.getPhoneType());
        f.setMilkType(req.getMilkType());
        f.setCustomRate(req.getCustomRate());
        return ResponseEntity.ok(farmerRepo.save(f));
    }

    @DeleteMapping("/farmers/{id}")
    public ResponseEntity<?> deleteFarmer(Authentication auth, @PathVariable Long id) {
        Farmer f = farmerRepo.findById(id).orElseThrow();
        if (!f.getCenterId().equals(cid(auth))) return ResponseEntity.status(403).build();
        farmerRepo.delete(f);
        return ResponseEntity.ok(Map.of("deleted", true));
    }

    @GetMapping("/collections")
    public List<MilkCollection> getCollections(Authentication auth, @RequestParam String date) {
        return collectionRepo.findByCenterIdAndDateOrderByIdDesc(cid(auth), date);
    }

    @PostMapping("/collections")
    public ResponseEntity<?> addCollection(Authentication auth, @RequestBody MilkCollection req) {
        req.setCenterId(cid(auth));
        req.setAmount(Math.round(req.getLiters() * req.getRate() * 100.0) / 100.0);
        return ResponseEntity.ok(collectionRepo.save(req));
    }

    @DeleteMapping("/collections/{id}")
    public ResponseEntity<?> deleteCollection(Authentication auth, @PathVariable Long id) {
        MilkCollection mc = collectionRepo.findById(id).orElseThrow();
        if (!mc.getCenterId().equals(cid(auth))) return ResponseEntity.status(403).build();
        collectionRepo.delete(mc);
        return ResponseEntity.ok(Map.of("deleted", true));
    }

    @GetMapping("/advances")
    public List<AdvanceRecord> getAdvances(Authentication auth) {
        return advanceRepo.findByCenterIdOrderByIdDesc(cid(auth));
    }

    @PostMapping("/advances")
    public ResponseEntity<?> addAdvance(Authentication auth, @RequestBody AdvanceRecord req) {
        Long centerId = cid(auth);
        Farmer f = farmerRepo.findByCenterIdAndFarmerCode(centerId, req.getFarmerCode())
                .orElseThrow(() -> new RuntimeException("Farmer code not found"));
        f.setAdvanceDue(f.getAdvanceDue() + req.getAmount());
        farmerRepo.save(f);

        req.setCenterId(centerId);
        req.setFarmerName(f.getName());
        return ResponseEntity.ok(advanceRepo.save(req));
    }

    @GetMapping("/dispatches")
    public List<CanDispatch> getDispatches(Authentication auth) {
        return dispatchRepo.findByCenterIdOrderByIdDesc(cid(auth));
    }

    @PostMapping("/dispatches")
    public ResponseEntity<?> addDispatch(Authentication auth, @RequestBody CanDispatch req) {
        req.setCenterId(cid(auth));
        return ResponseEntity.ok(dispatchRepo.save(req));
    }

    @GetMapping("/billing")
    public List<MilkCollection> getBilling(Authentication auth,
                                           @RequestParam(required = false) Integer farmerCode,
                                           @RequestParam String startDate,
                                           @RequestParam String endDate) {
        if (farmerCode != null) {
            return collectionRepo.findByCenterIdAndFarmerCodeAndDateBetweenOrderByDateAsc(cid(auth), farmerCode, startDate, endDate);
        }
        return collectionRepo.findByCenterIdAndDateBetweenOrderByFarmerCodeAscDateAsc(cid(auth), startDate, endDate);
    }

    @PostMapping("/billing/settle")
    public ResponseEntity<?> settleDue(Authentication auth, @RequestBody Map<String, Object> req) {
        Long centerId = cid(auth);
        Integer farmerCode = Integer.valueOf(req.get("farmerCode").toString());
        double deducted = Double.parseDouble(req.get("deductedAmount").toString());

        Farmer f = farmerRepo.findByCenterIdAndFarmerCode(centerId, farmerCode).orElseThrow();
        f.setAdvanceDue(Math.max(0.0, f.getAdvanceDue() - deducted));
        farmerRepo.save(f);
        return ResponseEntity.ok(Map.of("settled", true, "remainingDue", f.getAdvanceDue()));
    }
}
