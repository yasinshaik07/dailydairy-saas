package com.dailydairy.repository;
import com.dailydairy.model.Farmer;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
public interface FarmerRepository extends JpaRepository<Farmer, Long> {
    List<Farmer> findByCenterIdOrderByFarmerCodeAsc(Long centerId);
    Optional<Farmer> findByCenterIdAndFarmerCode(Long centerId, Integer farmerCode);
}
