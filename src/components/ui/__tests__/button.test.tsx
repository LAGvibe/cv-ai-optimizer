import { describe, expect, it, jest } from '@jest/globals'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Link from 'next/link'
import { Button } from '../button'

describe('Button Component', () => {
    it('should render with default props', () => {
        render(<Button>Click me</Button>)

        const button = screen.getByRole('button', { name: /click me/i })
        expect(button).toBeInTheDocument()
        expect(button).toHaveClass('bg-primary', 'text-primary-foreground')
    })

    it('should render with different variants', () => {
        const { rerender } = render(<Button variant="outline">Outline</Button>)
        expect(screen.getByRole('button')).toHaveClass('border', 'bg-background')

        rerender(<Button variant="destructive">Destructive</Button>)
        expect(screen.getByRole('button')).toHaveClass('bg-destructive', 'text-white')

        rerender(<Button variant="secondary">Secondary</Button>)
        expect(screen.getByRole('button')).toHaveClass('bg-secondary', 'text-secondary-foreground')

        rerender(<Button variant="ghost">Ghost</Button>)
        expect(screen.getByRole('button')).toHaveClass('hover:bg-accent')

        rerender(<Button variant="link">Link</Button>)
        expect(screen.getByRole('button')).toHaveClass('text-primary', 'underline-offset-4')
    })

    it('should render with different sizes', () => {
        const { rerender } = render(<Button size="sm">Small</Button>)
        expect(screen.getByRole('button')).toHaveClass('h-8')

        rerender(<Button size="lg">Large</Button>)
        expect(screen.getByRole('button')).toHaveClass('h-12')

        rerender(<Button size="icon">Icon</Button>)
        expect(screen.getByRole('button')).toHaveClass('size-10')
    })

    it('should be disabled when disabled prop is true', () => {
        render(<Button disabled>Disabled</Button>)

        const button = screen.getByRole('button')
        expect(button).toBeDisabled()
        expect(button).toHaveClass('disabled:opacity-50')
    })

    it('should handle click events', async () => {
        const handleClick = jest.fn()
        const user = userEvent.setup()

        render(<Button onClick={handleClick}>Click me</Button>)

        const button = screen.getByRole('button')
        await user.click(button)

        expect(handleClick).toHaveBeenCalledTimes(1)
    })

    it('should not handle click events when disabled', async () => {
        const handleClick = jest.fn()
        const user = userEvent.setup()

        render(<Button disabled onClick={handleClick}>Disabled</Button>)

        const button = screen.getByRole('button')
        await user.click(button)

        expect(handleClick).not.toHaveBeenCalled()
    })

    it('should render as a different element when asChild is true', () => {
        render(
            <Button asChild>
                <Link href="/test">Link Button</Link>
            </Button>
        )

        const link = screen.getByRole('link')
        expect(link).toBeInTheDocument()
        expect(link).toHaveAttribute('href', '/test')
    })

    it('should apply custom className', () => {
        render(<Button className="custom-class">Custom</Button>)

        const button = screen.getByRole('button')
        expect(button).toHaveClass('custom-class')
    })
})
