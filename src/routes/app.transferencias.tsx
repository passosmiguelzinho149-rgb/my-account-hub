import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CalendarDays, Eye, Landmark, ReceiptText, Send, UsersRound } from "lucide-react";
import { useState } from "react";
import { SubHeader } from "@/components/app/SubHeader";
import { ConfirmPanel, ErrorNote, Field, SelectField } from "@/components/app/OpKit";
import { ScheduledList } from "@/components/app/ScheduledList";
import { account, formatBRL } from "@/lib/mock-data";
import { addBeneficiary, formatDay, postTx, useBalance, useBank } from "@/lib/bank";
import { parseAmount } from "@/lib/pix";
import { cn } from "@/lib/utils";

export const Route=createFileRoute("/app/transferencias")({component:Transferencias});
const banks=["237 — Banco Bradesco S.A.","001 — Banco do Brasil S.A.","341 — Itaú Unibanco S.A.","033 — Banco Santander (Brasil) S.A.","104 — Caixa Econômica Federal","260 — Nu Pagamentos S.A."] as const;
function formatDocument(value:string){const d=value.replace(/\D/g,"").slice(0,14);if(d.length<=11)return d.replace(/(\d{3})(\d)/,"$1.$2").replace(/(\d{3})(\d)/,"$1.$2").replace(/(\d{3})(\d{1,2})$/,"$1-$2");return d.replace(/(\d{2})(\d)/,"$1.$2").replace(/(\d{3})(\d)/,"$1.$2").replace(/(\d{3})(\d)/,"$1/$2").replace(/(\d{4})(\d{1,2})$/,"$1-$2")}
function Transferencias(){
 const navigate=useNavigate();const balance=useBalance();const[name,setName]=useState("");const[doc,setDoc]=useState("");const[bank,setBank]=useState<string>(banks[0]);const[branch,setBranch]=useState("");const[acc,setAcc]=useState("");const[amount,setAmount]=useState("");const[date,setDate]=useState("");const[save,setSave]=useState(false);const[error,setError]=useState<string|null>(null);const[review,setReview]=useState(false);const[showBalance,setShowBalance]=useState(true);const value=parseAmount(amount);const internal=bank.startsWith("237");const type=internal?"Entre contas Bradesco":"TED para outro banco";
 const check=()=>{if(name.trim().length<3)return setError("Informe o nome do favorecido.");if(doc.replace(/\D/g,"").length<11)return setError("Informe um CPF ou CN
