import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TabPanel, Tabs } from './tabs';

const items = [
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta' },
];

function Choice() {
    const [v, setV] = useState('a');
    return <Tabs label="Trình độ" value={v} onChange={setV} items={items} />;
}

function Views() {
    const [v, setV] = useState('a');
    return (
        <>
            <Tabs label="Chức năng" panelId="views" value={v} onChange={setV} items={items} />
            <TabPanel id="views" value={v}>
                Content {v}
            </TabPanel>
        </>
    );
}

describe('Tabs', () => {
    it('is a radio group when it only chooses an option', async () => {
        render(<Choice />);
        expect(screen.getByRole('radiogroup', { name: 'Trình độ' })).toBeInTheDocument();
        const alpha = screen.getByRole('radio', { name: 'Alpha' });
        expect(alpha).toHaveAttribute('aria-checked', 'true');
        expect(screen.queryByRole('tab')).toBeNull();
        alpha.focus();
        await userEvent.keyboard('{ArrowRight}');
        expect(screen.getByRole('radio', { name: 'Beta' })).toHaveAttribute('aria-checked', 'true');
        expect(screen.getByRole('radio', { name: 'Beta' })).toHaveFocus();
    });

    it('is a tab list wired to its panel when it switches views', async () => {
        render(<Views />);
        const beta = screen.getByRole('tab', { name: 'Beta' });
        expect(beta).toHaveAttribute('aria-controls', 'views');
        await userEvent.click(beta);
        expect(beta).toHaveAttribute('aria-selected', 'true');
        const panel = screen.getByRole('tabpanel', { name: 'Beta' });
        expect(panel).toHaveAttribute('id', 'views');
        expect(panel).toHaveTextContent('Content b');
    });
});
