import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button, Stack, Typography } from '@mui/material';
import {
    resolveComposition,
    resolveTemplateConfiguration,
    templateDefaults,
} from '#framework/configuration/index.ts';
import {
    CompletionBody,
    FormSection,
    PageTemplate,
    ScreenTemplateProvider,
    SearchListTemplate,
    SummaryRows,
    WorkflowActions,
    WorkflowColumns,
    WorkflowFrame,
    WorkflowSection,
} from '.';
const meta = { title: 'Workspace/Existing screen templates' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
const steps = ['Registration', 'Confirmation', 'Completion'];
function WorkflowPreview({ templateId, review = false }: { templateId: string; review?: boolean }) {
    const sections = [
        {
            id: 'section.example',
            label: 'Information',
            node: (
                <WorkflowSection icon="person" title="Information">
                    {review ? (
                        <SummaryRows rows={[['Name', 'Sample name']]} />
                    ) : (
                        <label>
                            Name <input defaultValue="Sample name" />
                        </label>
                    )}
                </WorkflowSection>
            ),
        },
        {
            id: 'section.payment',
            label: 'Payment',
            node: (
                <WorkflowSection icon="payment" title="Payment">
                    {review ? (
                        <SummaryRows rows={[['Frequency', 'Monthly']]} />
                    ) : (
                        <label>
                            Frequency{' '}
                            <select defaultValue="monthly">
                                <option value="monthly">Monthly</option>
                                <option value="annual">Annual</option>
                            </select>
                        </label>
                    )}
                </WorkflowSection>
            ),
        },
    ];
    return (
        <ScreenTemplateProvider configuration={{ ...templateDefaults, templateId }}>
            <WorkflowFrame
                step={review ? 2 : 1}
                steps={steps}
                title={review ? 'Confirm information' : 'Information registration'}
                subtitle="Illustrative content, no backend request"
            >
                <WorkflowColumns
                    sections={sections}
                    aside={{
                        id: 'summary',
                        label: 'Summary',
                        node: (
                            <FormSection title="Summary">
                                <p>Sample product</p>
                            </FormSection>
                        ),
                    }}
                />
                <WorkflowActions>
                    <Button variant="outlined" disabled>
                        Back
                    </Button>
                    <Button variant="contained" disabled>
                        {review ? 'Submit' : 'Next'}
                    </Button>
                </WorkflowActions>
            </WorkflowFrame>
        </ScreenTemplateProvider>
    );
}
export const RegistrationTwoColumn: Story = {
    render: () => <WorkflowPreview templateId="registration-two-column" />,
};
export const RegistrationSingleColumn: Story = {
    render: () => <WorkflowPreview templateId="registration-single-column" />,
};
export const RegistrationTabbed: Story = {
    render: () => <WorkflowPreview templateId="registration-tabbed" />,
};
export const ConfirmationTwoColumn: Story = {
    render: () => <WorkflowPreview templateId="confirmation-two-column" review />,
};
export const ConfirmationSingleColumn: Story = {
    render: () => <WorkflowPreview templateId="confirmation-single-column" review />,
};
export const ConfirmationTabbed: Story = {
    render: () => <WorkflowPreview templateId="confirmation-tabbed" review />,
};
function CompletionPreview({ templateId }: { templateId: string }) {
    return (
        <ScreenTemplateProvider configuration={{ ...templateDefaults, templateId }}>
            <WorkflowFrame step={3} steps={steps} title="Completion" subtitle="Example result">
                <CompletionBody>
                    <Typography variant="h5" component="h2">
                        Request completed
                    </Typography>
                    <p>Sample receipt EX-001</p>
                    <Button disabled variant="contained">
                        View details
                    </Button>
                </CompletionBody>
            </WorkflowFrame>
        </ScreenTemplateProvider>
    );
}
export const CompletionCentered: Story = {
    render: () => <CompletionPreview templateId="completion-centered" />,
};
export const CompletionWide: Story = {
    render: () => <CompletionPreview templateId="completion-wide" />,
};
function DashboardPreview({ templateId }: { templateId: string }) {
    return (
        <ScreenTemplateProvider configuration={{ ...templateDefaults, templateId }}>
            <PageTemplate title="Dashboard">
                <FormSection title="Example workspace">
                    <p>Sample count: 12</p>
                </FormSection>
                <FormSection title="Summary">
                    <p>Example information</p>
                </FormSection>
            </PageTemplate>
        </ScreenTemplateProvider>
    );
}
export const DashboardStandard: Story = {
    render: () => <DashboardPreview templateId="dashboard-standard" />,
};
export const DashboardCompact: Story = {
    render: () => <DashboardPreview templateId="dashboard-compact" />,
};
function SearchPreview({ templateId }: { templateId: string }) {
    return (
        <ScreenTemplateProvider configuration={{ ...templateDefaults, templateId }}>
            <SearchListTemplate
                title="Search"
                filters={
                    <Stack spacing={1}>
                        <label>
                            Find record <input type="search" />
                        </label>
                        <Button disabled>Search</Button>
                    </Stack>
                }
            >
                <table style={{ width: '100%', textAlign: 'left' }}>
                    <caption>Example results</caption>
                    <thead>
                        <tr>
                            <th scope="col">Name</th>
                            <th scope="col">Reference</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Sample item</td>
                            <td>EX-001</td>
                        </tr>
                    </tbody>
                </table>
            </SearchListTemplate>
        </ScreenTemplateProvider>
    );
}
export const SearchStacked: Story = { render: () => <SearchPreview templateId="search-stacked" /> };
export const SearchSideFilter: Story = {
    render: () => <SearchPreview templateId="search-side-filter" />,
};

/** Runtime composition uses registered alternatives and keeps editable state above layout changes. */
export function DynamicCompositionExample() {
    const [extended, setExtended] = useState(false);
    const [value, setValue] = useState('');
    const template = resolveTemplateConfiguration(
        [
            {
                screens: {
                    Example: {
                        templateId: extended
                            ? 'registration-single-column'
                            : 'registration-two-column',
                    },
                },
            },
        ],
        { tenantId: 'example', productId: 'example' },
        ['example'],
        'Example',
        'registration-two-column',
        ['registration-two-column', 'registration-single-column'],
        ['section.information'],
    );
    const sections = resolveComposition(
        { 'section.information': ['standard', 'extended'] },
        [{ id: 'section.information', renderer: 'standard' }],
        extended ? [{ kind: 'replace', id: 'section.information', renderer: 'extended' }] : [],
        ['section.information'],
    ).map((section) => ({
        id: section.id,
        label: 'Information',
        node: (
            <FormSection
                title={
                    section.renderer === 'extended'
                        ? 'Extended information'
                        : 'Standard information'
                }
            >
                <label>
                    Shared value
                    <input value={value} onChange={(event) => setValue(event.target.value)} />
                </label>
            </FormSection>
        ),
    }));
    return (
        <ScreenTemplateProvider configuration={template}>
            <Button onClick={() => setExtended((old) => !old)}>Switch presentation</Button>
            <WorkflowColumns
                sections={sections}
                aside={{ id: 'summary', label: 'Summary', node: <p>Required summary</p> }}
            />
        </ScreenTemplateProvider>
    );
}
export const DynamicComposition: Story = { render: () => <DynamicCompositionExample /> };
