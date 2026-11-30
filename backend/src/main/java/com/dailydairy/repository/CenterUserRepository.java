package com.dailydairy.repository;
import com.dailydairy.model.CenterUser;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
public interface CenterUserRepository extends JpaRepository<CenterUser, Long> {
    Optional<CenterUser> findByEmail(String email);
}
