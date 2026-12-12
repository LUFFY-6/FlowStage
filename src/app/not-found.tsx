import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <span className="font-mono text-xs tracking-widest text-emerald-500">
        404
      </span>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-fg">
        未找到该页面
      </h1>
      <div className="mt-6">
        <Link href="/">
          <Button variant="default">
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
            <span>返回首页</span>
          </Button>
        </Link>
      </div>
    </div>
  );
}
