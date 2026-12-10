"use client";
import { lazy, type ComponentType } from 'react';
import { defineScreen, type ScreenDefinition } from './ScreenRuntime';
import type { WorkspaceContext } from '@framework/contracts';
/** Stable lazy definition and shared module promise. No user data is stored here. */
export function lazyScreen<Input,C extends WorkspaceContext>(id:string,load:()=>Promise<ScreenDefinition<Input,C>>){
    let pending:Promise<{default:ComponentType<import('./ScreenRuntime').ScreenProps<Input,C>>}>|undefined;
    function preload(){
        if(!pending)pending=load().then(definition=>{
            if(definition.id!==id)throw Error('Lazy screen ID mismatch: '+id);
            return {default:definition.Component};
        }).catch(error=>{pending=undefined;throw error;});
        return pending;
    }
    const Component=lazy(preload);
    return Object.freeze({definition:defineScreen<Input,C>({id,Component}),preload});
}
/** Start one likely next module after rendering; cancel on unmount. */
export function preloadWhenIdle(preload:()=>Promise<unknown>,timeout=1500){
    if(typeof window==='undefined')return ()=>undefined;
    const load=()=>{void preload().catch(()=>{/* Actual navigation handles the chunk failure. */});};
    if(typeof window.requestIdleCallback==='function'){
        const id=window.requestIdleCallback(load,{timeout});return ()=>window.cancelIdleCallback(id);
    }
    const id=window.setTimeout(load,timeout);return ()=>window.clearTimeout(id);
}
