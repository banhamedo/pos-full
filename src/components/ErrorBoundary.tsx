import React, { Component, ErrorInfo, ReactNode } from "react";
import { Button } from "./ui/button";
import { AlertTriangle } from "lucide-react";

interface Props {
    children: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
        error: null,
    };

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error("Uncaught error:", error, errorInfo);
    }

    public render() {
        if (this.state.hasError) {
            return (
                <div className="flex flex-col items-center justify-center min-h-screen bg-background p-4 text-center">
                    <div className="bg-destructive/10 p-4 rounded-full mb-4">
                        <AlertTriangle className="h-12 w-12 text-destructive" />
                    </div>
                    <h1 className="text-2xl font-bold mb-2">عذراً، حدث خطأ غير متوقع</h1>
                    <p className="text-muted-foreground mb-6 max-w-md">
                        حدث خلل بسيط في النظام. لا تقلق، تم تسجيل الخطأ. يمكنك المحاولة مرة أخرى.
                    </p>
                    <div className="flex gap-4">
                        <Button onClick={() => window.location.reload()} variant="default">
                            إعادة تحميل الصفحة
                        </Button>
                        <Button onClick={() => this.setState({ hasError: false })} variant="outline">
                            المحاولة مرة أخرى
                        </Button>
                    </div>
                    {process.env.NODE_ENV === 'development' && this.state.error && (
                        <pre className="mt-8 p-4 bg-muted rounded-lg text-left text-xs overflow-auto max-w-2xl mx-auto border border-border" dir="ltr">
                            {this.state.error.toString()}
                        </pre>
                    )}
                </div>
            );
        }

        return this.props.children;
    }
}
