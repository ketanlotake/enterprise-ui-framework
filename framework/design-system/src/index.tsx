"use client";
import { Button, type ButtonProps, TextField, type TextFieldProps, createTheme, ThemeProvider, CssBaseline } from '@mui/material';
import { type ReactNode, useMemo } from 'react';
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
export function AppButton(props: ButtonProps) { return <Button variant="contained" {...props}/>; }
export function AppField(props: TextFieldProps) { return <TextField fullWidth size="small" {...props}/>; }
