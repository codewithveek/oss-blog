'use client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactNode } from 'react'
import '../lib/http'

const queryClient = new QueryClient()
export default function ReactQueryCleint({children}:{children:ReactNode}) {
    return (
        <QueryClientProvider client={queryClient}>
           {children}
        </QueryClientProvider>
    )

}