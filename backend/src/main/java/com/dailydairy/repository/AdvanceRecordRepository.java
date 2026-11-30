package com.dailydairy.repository;
import com.dailydairy.model.AdvanceRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface AdvanceRecordRepository extends JpaRepository<AdvanceRecord, Long> {
    List<AdvanceRecord> findByCenterIdOrderByIdDesc(Long centerId);
}
