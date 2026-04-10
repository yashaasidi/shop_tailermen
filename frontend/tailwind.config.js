/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                primary: {
                    light: '#1E293B',
                    DEFAULT: '#1E293B',
                    dark: '#0F172A',
                },
                secondary: '#10B981',
                accent: '#F59E0B',
                background: {
                    light: '#F8FAFC',
                    dark: '#111827',
                },
                text: {
                    light: '#111827',
                    dark: '#F3F4F6',
                }
            },
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
            },
        },
    },
    plugins: [],
}
