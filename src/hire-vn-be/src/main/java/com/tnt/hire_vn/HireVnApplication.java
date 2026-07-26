package com.tnt.hire_vn;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@EnableJpaAuditing
@SpringBootApplication
public class HireVnApplication {

	public static void main(String[] args) {
		SpringApplication.run(HireVnApplication.class, args);
	}
}
