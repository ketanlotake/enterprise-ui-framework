package com.example.enterprise;

import org.springframework.stereotype.Component;
import com.example.enterprise.Models.ApplicationInput;

@Component
public final class LifeDesignPayloadRule implements ProductPayloadRule {
    public String productId(){return "life";}
    public String payloadName(){return "Life product design";}
    public boolean isPresent(ApplicationInput input){return input.lifeDesign()!=null;}
}
