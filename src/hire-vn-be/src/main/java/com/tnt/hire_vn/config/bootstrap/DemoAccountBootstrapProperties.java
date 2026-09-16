package com.tnt.hire_vn.config.bootstrap;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.bootstrap.demo-accounts")
public record DemoAccountBootstrapProperties(
        boolean enabled,
        String hrEmail,
        String hrPassword,
        String hrFullName,
        String candidateEmail,
        String candidatePassword,
        String candidateFullName) {}
