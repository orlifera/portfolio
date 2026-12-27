import ThemeToggle from "@/components/ThemeToggle";

export default function Footer() {
    return (
        <footer className="pb-32">
            <div className="shell flex flex-col gap-3 pt-10 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                <p>Made by hand in Padua.</p>
                <ThemeToggle className="flex h-11 w-fit items-center gap-2 rounded-full border px-4 text-foreground md:hidden" />
                <p>© {new Date().getFullYear()} Orlando V. M. Ferazzani. All rights reserved.</p>
            </div>
        </footer>
    )
}
