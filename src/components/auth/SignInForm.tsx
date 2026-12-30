"use client";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import type React from "react";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";

export default function SignInForm() {
	const [showPassword, setShowPassword] = useState(false);
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const router = useRouter();
	const searchParams = useSearchParams();

	useEffect(() => {
		const errorParam = searchParams.get("error");
		if (errorParam) {
			setError(decodeURIComponent(errorParam));
		}
	}, [searchParams]);

	const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();

		if (!email || !password) {
			setError("Por favor ingresa tu email y contraseña");
			return;
		}

		setError("");
		setIsLoading(true);

		try {
			const result = await signIn("credentials", {
				email,
				password,
				userAgent: navigator.userAgent,
				redirect: false,
			});

			if (result?.error) {
				setError(result.error);
			} else {
				router.push("/admin/dashboard");
			}
		} catch (error) {
			console.error("Login error:", error);
			setError("Ocurrió un error inesperado");
		} finally {
			setIsLoading(false);
		}
	};

	const handleSubmitWithGoogle = () => {
		document.cookie = `client-user-agent=${encodeURIComponent(navigator.userAgent)}; path=/; max-age=300; SameSite=Lax`;
		signIn("google", {
			callbackUrl: "/admin/dashboard",
		});
	};

	// Campos como en el login de NextWeb: oscuros, altos y con borde petróleo al enfocar.
	const campo =
		"h-14 rounded-xl border-white/10 bg-[#0a1322] px-4 text-[15px] text-white shadow-none placeholder:text-slate-400 dark:bg-[#0a1322] focus-visible:border-[#0BB8CB] focus-visible:ring-[#0BB8CB]/25";

	return (
		<div className="w-full max-w-[25rem]">
			<Image
				width={168}
				height={38}
				src="/images/logo/logo-dark.svg"
				alt="Legalistas"
				loading="eager"
				className="mb-10 h-8 w-auto lg:hidden"
			/>
			<header className="mb-7">
				<h1 className="text-[1.7rem] font-bold tracking-tight text-white">
					Entrá al Back Office
				</h1>
				<p className="mt-1.5 text-sm leading-relaxed text-slate-400">
					Ingresá con tu cuenta de Legalistas.
				</p>
			</header>

			{error && (
				<p
					role="alert"
					className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
				>
					{error}
				</p>
			)}

			<button
				type="button"
				onClick={handleSubmitWithGoogle}
				className="flex h-[52px] w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] text-[15px] font-semibold text-white transition-colors hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0BB8CB]/40"
			>
				<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
					<path
						d="M18.7511 10.1944C18.7511 9.47495 18.6915 8.94995 18.5626 8.40552H10.1797V11.6527H15.1003C15.0011 12.4597 14.4654 13.675 13.2749 14.4916L13.2582 14.6003L15.9087 16.6126L16.0924 16.6305C17.7788 15.1041 18.7511 12.8583 18.7511 10.1944Z"
						fill="#4285F4"
					/>
					<path
						d="M10.1788 18.75C12.5895 18.75 14.6133 17.9722 16.0915 16.6305L13.274 14.4916C12.5201 15.0068 11.5081 15.3666 10.1788 15.3666C7.81773 15.3666 5.81379 13.8402 5.09944 11.7305L4.99473 11.7392L2.23868 13.8295L2.20264 13.9277C3.67087 16.786 6.68674 18.75 10.1788 18.75Z"
						fill="#34A853"
					/>
					<path
						d="M5.10014 11.7305C4.91165 11.186 4.80257 10.6027 4.80257 9.99992C4.80257 9.3971 4.91165 8.81379 5.09022 8.26935L5.08523 8.1534L2.29464 6.02954L2.20333 6.0721C1.5982 7.25823 1.25098 8.5902 1.25098 9.99992C1.25098 11.4096 1.5982 12.7415 2.20333 13.9277L5.10014 11.7305Z"
						fill="#FBBC05"
					/>
					<path
						d="M10.1789 4.63331C11.8554 4.63331 12.9864 5.34303 13.6312 5.93612L16.1511 3.525C14.6035 2.11528 12.5895 1.25 10.1789 1.25C6.68676 1.25 3.67088 3.21387 2.20264 6.07218L5.08953 8.26943C5.81381 6.15972 7.81776 4.63331 10.1789 4.63331Z"
						fill="#EB4335"
					/>
				</svg>
				Continuar con Google
			</button>

			<p className="my-5 flex items-center gap-3 text-[13px] text-slate-500 before:h-px before:flex-1 before:bg-white/10 after:h-px after:flex-1 after:bg-white/10">
				o con tu email
			</p>

			<form onSubmit={handleSubmit} className="space-y-4">
				<label htmlFor="email" className="sr-only">
					Email
				</label>
				<Input
					id="email"
					type="email"
					name="email"
					autoComplete="email"
					placeholder="Email"
					value={email}
					onChange={(e) => setEmail(e.target.value)}
					className={campo}
				/>

				<div>
					<label htmlFor="password" className="sr-only">
						Contraseña
					</label>
					<div className="relative">
						<Input
							id="password"
							type={showPassword ? "text" : "password"}
							name="password"
							autoComplete="current-password"
							placeholder="Contraseña"
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							className={`${campo} pr-12`}
						/>
						<button
							type="button"
							onClick={() => setShowPassword(!showPassword)}
							aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
							className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors hover:text-white"
						>
							{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
						</button>
					</div>
					<div className="mt-2 text-right">
						<Link
							href="/reset-password"
							className="text-[13px] text-slate-400 transition-colors hover:text-[#5EE6F2]"
						>
							¿Olvidaste tu contraseña?
						</Link>
					</div>
				</div>

				<button
					type="submit"
					disabled={isLoading}
					className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#09A4B5] text-[15px] font-semibold text-white shadow-[0_12px_32px_-10px_rgba(9,164,181,0.75)] transition-colors hover:bg-[#0BB8CB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EE6F2]/60 disabled:opacity-70"
				>
					{isLoading ? (
						<>
							<Loader2 className="h-4 w-4 animate-spin" />
							Entrando…
						</>
					) : (
						"Entrar"
					)}
				</button>
			</form>
		</div>
	);
}
