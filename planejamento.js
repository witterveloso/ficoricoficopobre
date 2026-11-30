"use strict";
(function(){
function forecast({received=0,spent=0,expected=0,pending=0,previousLate=0}){
 const cents=v=>Math.round(v*100);
 const actual=cents(received)-cents(spent);
 const closing=actual+cents(expected)-cents(pending);
 return {actual:actual/100,closing:closing/100,afterLate:(closing-cents(previousLate))/100};
}

function purchase({available,price,installments,buffer}){
 if(![available,price,buffer,installments].every(Number.isFinite)||price<=0||buffer<0||!Number.isInteger(installments)||installments<1||installments>60)return null;
 const total=Math.round(price*100), first=Math.ceil(total/installments), rest=Math.round(available*100)-first-Math.round(buffer*100);
 return {first:first/100,remaining:rest/100,total:total/100,other:(total-first)/100};
}

function savings(goal){
 if(!Number.isFinite(goal)||goal<0.52||goal>100000000)return null;
 const cents=Math.round(goal*100), weights=1378, rest=cents-52;
 return Array.from({length:52},(_,i)=>{const n=i+1;return (1+Math.floor(rest*n*(n+1)/2/weights)-Math.floor(rest*i*(i+1)/2/weights))/100;});
}

function mount(host,snapshot){
 if(!host)return;
 const fmt=v=>v.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
 if(!host.dataset.ready){
 host.dataset.ready="1";
 host.innerHTML=`<style>
 #frfp-plan{background:var(--surface,#fff);border:1px solid var(--line,#ddd);border-radius:20px;padding:16px;min-width:0}
 #frfp-plan h2{font:800 23px/1.2 var(--f-display,system-ui);margin:0 0 4px}
 #frfp-plan h3{font-size:16px;margin:0 0 8px}
 #frfp-plan p{margin:8px 0;overflow-wrap:anywhere}
 #frfp-plan .fp-muted{font-size:13px;color:var(--muted,#555)}
 #frfp-plan .fp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}
 #frfp-plan .fp-cell{background:var(--sunk,#f5f5f5);border-radius:12px;padding:10px;min-width:0}
 #frfp-plan .fp-cell span{display:block;font-size:12px;color:var(--muted,#555)}
 #frfp-plan .fp-cell b{display:block;font-size:clamp(15px,4vw,19px);overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
 #frfp-plan .fp-highlight{border:1px solid var(--line,#ddd);padding:12px;border-radius:12px;margin:10px 0;background:var(--bg,#fafafa)}
 #frfp-plan .fp-highlight strong{display:block;font-size:26px;overflow-wrap:anywhere}
 #frfp-plan .fp-good{color:var(--ok,#075b36)} #frfp-plan .fp-bad{color:var(--bad,#a42424)}
 #frfp-plan details{border-top:1px solid var(--line,#ddd);padding:12px 0 2px}
 #frfp-plan summary{cursor:pointer;font-weight:700;min-height:44px;display:list-item;padding:10px 0}
 #frfp-plan label{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600;min-width:0}
 #frfp-plan input,#frfp-plan select{width:100%;min-width:0;border:1px solid var(--line,#ccc);border-radius:9px;background:var(--surface,#fff);padding:9px;color:inherit;font:inherit;font-size:16px;min-height:44px}
 #frfp-plan .fp-result{padding:10px;background:var(--sunk,#f5f5f5);border-radius:10px}
 #frfp-plan ol{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;padding:0;list-style:none;max-height:280px;overflow:auto}
 #frfp-plan li{font-size:13px;padding:8px;background:var(--sunk,#f5f5f5);border-radius:8px;overflow-wrap:anywhere}
 @media(max-width:350px){#frfp-plan .fp-grid,#frfp-plan ol{grid-template-columns:1fr}}
 </style><h2 id="fp-title">Planejamento inteligente</h2><p class="fp-muted" id="fp-month"></p>
 <div class="fp-grid"><div class="fp-cell"><span>Saldo registrado</span><b id="fp-actual"></b></div><div class="fp-cell"><span>Entradas a receber</span><b id="fp-expected"></b></div><div class="fp-cell"><span>Contas do mês a pagar</span><b id="fp-pending"></b></div><div class="fp-cell"><span>Atrasos de meses anteriores</span><b id="fp-late"></b></div></div>
 <div class="fp-highlight"><span class="fp-muted">Resultado previsto do mês</span><strong id="fp-closing"></strong><p id="fp-after"></p></div>
 <p class="fp-muted">Projeção dos lançamentos cadastrados, sem saldo bancário inicial, despesas futuras não registradas ou juros de atraso. Atrasos anteriores: janela de até 12 meses.</p>
 <details><summary>Posso comprar isso?</summary><p class="fp-muted">Simule uma compra ainda não cadastrada, com primeira parcela neste mês. Informe o preço total já com juros, se houver.</p>
 <div class="fp-grid"><label>Preço total (R$)<input id="fp-price" type="number" min="0.01" max="100000000" step="0.01" inputmode="decimal" placeholder="0,00"></label><label>Parcelas<select id="fp-n"></select></label><label>Margem que quer preservar (R$)<input id="fp-buffer" type="number" min="0" max="100000000" step="0.01" inputmode="decimal" value="0"></label></div>
 <p class="fp-result" id="fp-purchase" aria-live="polite"></p><p class="fp-muted">Não é autorização de compra. As parcelas futuras exigem orçamento próprio; a simulação não cria lançamentos.</p></details>
 <details><summary>Desafio de economia — 52 semanas</summary><p class="fp-muted">Escolha uma meta e veja um plano crescente de depósitos ao longo de um ano, sem juros.</p><label>Meta em reais<input id="fp-goal" type="number" min="0.52" max="100000000" step="0.01" value="1378" inputmode="decimal"></label><p class="fp-result" id="fp-goal-result" aria-live="polite"></p><ol id="fp-weeks" aria-label="Depósitos por semana" tabindex="0"></ol><p class="fp-muted">Plano de referência; não movimenta dinheiro nem registra depósitos. Use as metas em Dicas para acompanhar o que guardou.</p></details>`;
 const q=id=>host.querySelector("#"+id);
 for(let n=1;n<=60;n++){const o=document.createElement("option");o.value=String(n);o.textContent=n===1?"À vista":n+"x";q("fp-n").append(o);}
 const number=id=>q(id).valueAsNumber;
 host.updatePurchase=()=>{
 const s=host.snapshot,f=forecast(s),o=q("fp-purchase"),price=number("fp-price"),buffer=number("fp-buffer");
 const p=purchase({available:f.afterLate,price,installments:Number(q("fp-n").value),buffer});
 if(!p||!q("fp-price").validity.valid||!q("fp-buffer").validity.valid){o.textContent="Informe um preço válido e uma margem igual ou maior que zero.";return;}
 if(!s.hasData){o.textContent="Cadastre entradas e despesas para avaliar a compra com seu orçamento.";return;}
 o.textContent=(p.remaining<0?"Faltariam "+fmt(-p.remaining)+" para preservar sua margem.":"Restariam "+fmt(p.remaining)+" além da margem escolhida.")+" Primeira parcela estimada: "+fmt(p.first)+". Total das parcelas futuras: "+fmt(p.other)+".";
 };
 host.updateSavings=()=>{
 const goal=number("fp-goal"),a=savings(goal),o=q("fp-goal-result"),list=q("fp-weeks");
 list.replaceChildren();
 if(!a||!q("fp-goal").validity.valid){o.textContent="Informe uma meta entre R$ 0,52 e R$ 100 milhões.";return;}
 o.textContent="Meta: "+fmt(goal)+" · Média semanal: "+fmt(goal/52)+" · Comece com "+fmt(a[0])+".";
 a.forEach((v,i)=>{const li=document.createElement("li");li.textContent="Semana "+(i+1)+": "+fmt(v);list.append(li);});
 };
 for(const id of ["fp-price","fp-n","fp-buffer"])q(id).addEventListener("input",host.updatePurchase);
 q("fp-goal").addEventListener("input",host.updateSavings);host.updateSavings();
 }
 host.snapshot=snapshot;
 const f=forecast(snapshot),q=id=>host.querySelector("#"+id);
 q("fp-month").textContent=snapshot.month+(snapshot.examples?" · Inclui lançamentos de exemplo":"");
 for(const [id,v] of [["fp-actual",f.actual],["fp-expected",snapshot.expected],["fp-pending",snapshot.pending],["fp-late",snapshot.previousLate],["fp-closing",f.closing]]){
 q(id).textContent=snapshot.hasData?fmt(v):"—";
 q(id).className=id==="fp-closing"&&snapshot.hasData?(v<0?"fp-bad":"fp-good"):"";
 }
 q("fp-after").textContent=snapshot.hasData?"Se quitar também os atrasos anteriores: "+fmt(f.afterLate):"Cadastre entradas e despesas para começar a planejar.";
 host.updatePurchase();
}
window.FRFPPlanning={mount};
})();
