// Input: JVM command-line arguments.
// Flow: Start Spring Boot with the existing application class.
// Output: Running demo backend application context.

package com.example.enterprise;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class DemoApplication {
    public static void main(String[] args) {
        SpringApplication.run(DemoApplication.class, args);
    }
}
