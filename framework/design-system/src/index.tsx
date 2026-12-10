"use client";
import { Button, type ButtonProps, TextField, type TextFieldProps, createTheme, ThemeProvider, CssBaseline } from '@mui/material';
import { type ReactNode, useMemo, createContext, useContext } from 'react';
import type { ComponentConfiguration } from '@framework/configuration';
const ComponentConfigurationContext = createContext<{screenId:string;configuration:ComponentConfiguration}>({screenId:'',configuration:{}});
export function ComponentConfigurationProvider({screenId,configuration,children}:{screenId:string;configuration:ComponentConfiguration;children:ReactNode}) {
    const value=useMemo(()=>({screenId,configuration}),[screenId,configuration]);
    return <ComponentConfigurationContext.Provider value={value}>{children}</ComponentConfigurationContext.Provider>;
}
export function useComponentPresentation(id?:string) {
    const {screenId,configuration}=useContext(ComponentConfigurationContext);
    return id ? configuration[screenId+'.'+id] : undefined;
}
export interface Brand {
    name: string;
    primary: string;
    radius: number;
}
export function DesignProvider({ brand, children }: {
    brand: Brand;
    children: ReactNode;
}) {
    const theme = useMemo(() => createTheme({ palette: { primary: { main: brand.primary }, background: { default: '#f4f6fa' } }, shape: { borderRadius: brand.radius }, typography: { fontFamily: '-apple-system, BlinkMacSystemFont, Segoe UI, Arial, sans-serif' }, components: { MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { textTransform: 'none' } } } } }), [brand]);
    return <ThemeProvider theme={theme}><CssBaseline />{children}</ThemeProvider>;
}
export function AppButton({configId,configurableVisibility=false,children,...props}: ButtonProps & {configId?:string;configurableVisibility?:boolean}) {
    const config=useComponentPresentation(configId);
    if(configurableVisibility && config?.visible===false)return null;
    return <Button variant="contained" {...props}>{config?.label??children}</Button>;
}
export function AppField({configId, ...props}: TextFieldProps & {configId?:string}) {
    const config=useComponentPresentation(configId??(props.name?'field.'+props.name:undefined));
    // Never hide/disable inputs or override validation via presentation patches.
    return <TextField fullWidth size="small" {...props} label={config?.label??props.label} helperText={props.error?props.helperText:config?.description??props.helperText}/>;
}
