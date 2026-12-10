package com.example.enterprise;
import com.fasterxml.jackson.databind.*;
import java.io.IOException;
import java.util.*;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import static com.example.enterprise.Models.*;
@Component
public final class ComponentPolicy {
    private final JsonNode layers, tenants;
    private final ObjectMapper mapper;
    public ComponentPolicy(ObjectMapper mapper) throws IOException {
        this.mapper=mapper;
        try(var s=new ClassPathResource("component-config.json").getInputStream()){layers=mapper.readTree(s);}
        try(var s=new ClassPathResource("tenant-catalog.json").getInputStream()){tenants=mapper.readTree(s).path("tenants");}
    }
    public void validate(Context ctx, ApplicationInput input) {
        Set<String> ancestry=new HashSet<>();
        for(String id=ctx.tenantId();id!=null;){
            if(!ancestry.add(id)||!tenants.has(id))throw new IllegalArgumentException("Invalid hierarchy");
            JsonNode node=tenants.get(id);id=node.has("parentId")?node.get("parentId").asText():null;
        }
        JsonNode body=mapper.valueToTree(input);
        for(JsonNode layer:layers){
            if(layer.has("tenantId")&&!ancestry.contains(layer.get("tenantId").asText()))continue;
            if(layer.has("productId")&&!ctx.productId().equals(layer.get("productId").asText()))continue;
            var entries=layer.path("components").fields();
            while(entries.hasNext()){
                var entry=entries.next();String id=entry.getKey();
                if(!id.startsWith("A101.field."))continue;
                JsonNode value=body;
                for(String part:id.substring("A101.field.".length()).split("\\."))value=value.path(part);
                JsonNode c=entry.getValue();
                String str=value.isMissingNode()||value.isNull()?"":value.asText();
                boolean invalid=false;
                if(str.isEmpty())invalid=c.path("required").asBoolean(false)||c.path("readOnly").asBoolean(false)&&!str.equals(c.path("defaultValue").asText());
                else{
                    if(c.has("options")){boolean match=false;for(JsonNode option:c.get("options"))if(str.equals(option.asText()))match=true;invalid|=!match;}
                    if(c.path("readOnly").asBoolean(false))invalid|=!str.equals(c.path("defaultValue").asText());
                    if(c.has("minLength"))invalid|=str.length()<c.get("minLength").asInt();
                    if(c.has("maxLength"))invalid|=str.length()>c.get("maxLength").asInt();
                    if(c.has("min")||c.has("max")||c.has("precision")){
                        try{
                            var n=new java.math.BigDecimal(str);
                            if(c.has("min"))invalid|=n.compareTo(c.get("min").decimalValue())<0;
                            if(c.has("max"))invalid|=n.compareTo(c.get("max").decimalValue())>0;
                            if(c.has("precision"))invalid|=!str.matches("\\d+(\\.\\d+)?")||n.scale()>c.get("precision").asInt();
                        }catch(NumberFormatException ex){invalid=true;}
                    }
                }
                if(invalid)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Configured field constraint failed: "+id);
            }
        }
    }
}
