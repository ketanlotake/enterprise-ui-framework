"use client";
import { defineApplicationVariant, ApplicationWorkflow, type ApplicationVariant, type CoverageComponent, type RegistrationRenderer, type ReviewRenderer, type ProductValidation } from '@company/application';
import { EmploymentSection } from '@company/tenants';
import { scopeKey, type AppContext, type ProductId, type TenantId } from '@workspace/scope';
import { SCREEN_IDS } from '#workspace/screen-ids';
import type { ApplicationConfiguration } from '@workspace/configuration-types';
import { createConfigurationCache } from '@framework/configuration';
/** Product-local executable registration; only the selected lazy host imports its implementations. */
export interface ProductUiDefinition {
    readonly id:ProductId;
    readonly title:string;
    readonly coverageTitle:string;
    readonly coverageLabel:ApplicationVariant['coverageLabel'];
    readonly coverageRenderers:Readonly<Record<string,CoverageComponent>>;
    readonly registrationRenderers?:Readonly<Record<string,RegistrationRenderer>>;
    readonly reviewRenderers?:Readonly<Record<string,ReviewRenderer>>;
    readonly defaults?:ApplicationVariant['productDefaults'];
    readonly validate?:ProductValidation;
}
export function createProductHost(definition:ProductUiDefinition) {
    const variants=createConfigurationCache<ApplicationVariant>(()=>true,128);
    const registrationRenderers=Object.freeze({...definition.registrationRenderers});
    const reviewRenderers=Object.freeze({...definition.reviewRenderers});
    function resolveVariant(scope:{tenantId:TenantId;productId:ProductId},snapshot:ApplicationConfiguration){
        if(scope.productId!==definition.id||snapshot.scope.tenantId!==scope.tenantId||snapshot.scope.productId!==scope.productId)throw Error('Product host scope mismatch');
        const policy=snapshot.policy,title=policy.title??definition.title,configuration=snapshot.components;
        const renderer=snapshot.composition[SCREEN_IDS.registration].find(section=>section.id==='coverage')?.renderer;
        const Coverage=renderer&&Object.hasOwn(definition.coverageRenderers,renderer)?definition.coverageRenderers[renderer]:undefined;
        if(!Coverage)throw Error('Unregistered coverage renderer: '+renderer);
        const key=JSON.stringify([snapshot.composition,configuration,policy.coverageOptions,policy.employerRequired,policy.submitLabel,title]);
        return variants(key,()=>defineApplicationVariant({
            composition:snapshot.composition,Coverage,coverageTitle:definition.coverageTitle,coverageLabel:definition.coverageLabel,title,
            coverageOptions:policy.coverageOptions,employerRequired:policy.employerRequired,registrationRenderers,reviewRenderers,
            productDefaults:definition.defaults,validateProduct:definition.validate,configuration,
            submitLabel:policy.submitLabel,Extra:policy.employerRequired?EmploymentSection:undefined
        }));
    }
    function ProductHost({ctx,configuration}:{ctx:AppContext;configuration:ApplicationConfiguration}){
        return <ApplicationWorkflow key={JSON.stringify(scopeKey(ctx))} workspace={ctx} variant={resolveVariant(ctx,configuration)} templates={configuration.templates}/>;
    }
    return Object.freeze({ProductHost,resolveVariant});
}
