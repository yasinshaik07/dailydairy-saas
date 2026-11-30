package com.dailydairy.repository;
import com.dailydairy.model.CanDispatch;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface CanDispatchRepository extends JpaRepository<CanDispatch, Long> {
    List<CanDispatch> findByCenterIdOrderByIdDesc(Long centerId);
}
