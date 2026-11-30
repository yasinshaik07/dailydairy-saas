package com.dailydairy.repository;
import com.dailydairy.model.MilkCollection;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface MilkCollectionRepository extends JpaRepository<MilkCollection, Long> {
    List<MilkCollection> findByCenterIdAndDateOrderByIdDesc(Long centerId, String date);
    List<MilkCollection> findByCenterIdAndFarmerCodeAndDateBetweenOrderByDateAsc(Long centerId, Integer farmerCode, String startDate, String endDate);
    List<MilkCollection> findByCenterIdAndDateBetweenOrderByFarmerCodeAscDateAsc(Long centerId, String startDate, String endDate);
}
