import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { Component, DestroyRef, ElementRef, EventEmitter, inject, Input, OnInit, Output, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { MatTable } from '@angular/material/table';
import { ActivatedRoute } from '@angular/router';
import { NumericValueType, RxwebValidators } from '@rxweb/reactive-form-validators';
import { FurnizoriAutocompleteComponent } from 'src/app/nomenclatoare/furnizori/furnizori-autocomplete/furnizori-autocomplete.component';
import { furnizoriDTO } from 'src/app/nomenclatoare/furnizori/furnizori-item/furnizori.model';
import { FurnizoriService } from 'src/app/nomenclatoare/furnizori/furnizori.service';
import { ProduseAutocompleteComponent } from 'src/app/nomenclatoare/produse/produse-autocomplete/produse-autocomplete.component';
import { produseDTO } from 'src/app/nomenclatoare/produse/produse-item/produse.model';
import { ProduseService } from 'src/app/nomenclatoare/produse/produse.service';
import { umDTO } from 'src/app/nomenclatoare/um/um-item/um.model';
import { UMService } from 'src/app/nomenclatoare/um/um.service';
import { produseComandaDTO } from '../comenzi-item/comenzi.model';

@Component({
    selector: 'app-comenzi-produse-autocomplete',
    templateUrl: './comenzi-produse-autocomplete.component.html',
    styleUrls: ['./comenzi-produse-autocomplete.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class ComenziProduseAutocompleteComponent implements OnInit {

  private destroyRef = inject(DestroyRef);
  constructor(private activatedRoute: ActivatedRoute, private formBuilder:FormBuilder, 
    private produseService: ProduseService, private umService: UMService, private furnizorService: FurnizoriService) { 
    this.selectedProdus = [];
    this.produsToDisplay = [];    
  }  
  public form!: FormGroup;

  produsCtrl: FormControl = new FormControl();
  public furnizorFormGroup!: FormGroup;

  @Input() preselectedProdus:produseDTO|undefined;
  @Input() preselectFurnizor:furnizoriDTO|undefined;
  @Input() selectedProdus: produseComandaDTO[];
  produsToDisplay: produseComandaDTO[];
  umList: umDTO[]=[];
  @Output()
  onOptionSelected: EventEmitter<string> = new EventEmitter<string>();
  
  columnsToDisplay = ['codProdus', 'produsNume', 'furnizorNume', 'cantitate', 'um', 'cutii', 'pretUm', 'discount', 'valoare', 'actions']

  @ViewChild(MatTable)
  table!: MatTable<any>;
  @ViewChild(ProduseAutocompleteComponent)
  produsAuto!: ProduseAutocompleteComponent;

  @ViewChild(FurnizoriAutocompleteComponent)
  furnizoriAuto!: FurnizoriAutocompleteComponent;
  @ViewChild("cantitate") _cantitate!: ElementRef<HTMLInputElement>;

  perCutieSet!: number;
  pretSet!: number;
  isEditMode: boolean=false;
  /** The table row loaded into the form by edit(); saveChanges() replaces this row. */
  private editingRow: produseComandaDTO | null = null;

  ngOnInit(): void {
    this.form = this.formBuilder.group({
      produsId:[null, {validators:[Validators.required]}],
      produsNume:'',      
      furnizorId:[null,{validators:[RxwebValidators.required({conditionalExpression:(x: any) => x.isCategory == false  })]}],
      furnizorNume:'',
      um: '',
      umId: ['', {validators:[RxwebValidators.required()]}],
      cantitate: [null, {
        validators: [
          RxwebValidators.required({ conditionalExpression: (x: any) => x.isCategory == false }),
          RxwebValidators.numeric({ acceptValue: NumericValueType.Both, allowDecimal: true }),
          RxwebValidators.lessThanEqualTo({fieldName:'produsStocValoare', message: 'Stoc prea mic', conditionalExpression:(x: any) => x.isStoc == true }),          
        ]
      }],
      cutii: [null, {validators:[RxwebValidators.required({conditionalExpression:(x: any) => x.isCategory == false  }), RxwebValidators.numeric({acceptValue:NumericValueType.Both  ,allowDecimal:true })]}],
      pretUm: [null, {validators:[RxwebValidators.required({conditionalExpression:(x: any) => x.isCategory == false  }), RxwebValidators.numeric({acceptValue:NumericValueType.Both  ,allowDecimal:true })]}],
      valoare: [null, {validators:[RxwebValidators.required({conditionalExpression:(x: any) => x.isCategory == false  }), RxwebValidators.numeric({acceptValue:NumericValueType.Both  ,allowDecimal:true })]}],
      discount: null,
      codProdus:'',
      produsStocValoare: 0,
      id: null, oferteProdusId:null, isInComandaFurnizor: false, disponibilitate:null, isCategory: false, depozit:null, sort: null, isStoc: false, discountValoare: null
    });    
    
    this.loadProduseList();
    
    this.furnizorFormGroup = new FormGroup({
      furnizorId: new FormControl()
    });
    this.produsCtrl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(value => {
        this.produseService.searchByNameComanda(value)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe(produs => {
            this.produsToDisplay = produs;
          });
      })

    this.umService.getAll()
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe(um=>{
      this.umList=um;
    })
  }

  loadProduseList(){
    this.produseService.getProduseAutocompleteComanda()
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe(produse=>{
      this.produsToDisplay = produse;
    });    
  }
    
  selectFurnizor(furnizor: any){
    this.form.get('furnizorId')?.setValue(furnizor?.id);
    this.form.get('furnizorNume')?.setValue(furnizor?.nume);
 }

 selectProdus(produs: any){  
  //reset some values
  this.form.controls['cantitate']?.setValue(null);
  this.form.controls['cutii']?.setValue(null);
  this.form.controls['valoare']?.setValue(null);

  this.form.get('produsId')?.setValue(produs?.id);
  this.form.get('produsNume')?.setValue(produs?.nume);
  this.form.get('codProdus')?.setValue(produs?.cod);
  if(produs != undefined && produs.prefFurnizorId !=undefined){
    this.form.get('furnizorId')?.setValue(produs.prefFurnizorId);
    this.form.get('furnizorNume')?.setValue(produs.prefFurnizor);
    this.furnizorService.getById(produs.prefFurnizorId)
    .pipe(takeUntilDestroyed(this.destroyRef))    
    .subscribe(furnizor=>{
      this.preselectFurnizor = furnizor;
    });
  }
  this.form.controls['pretUm']?.setValue(produs?.pret);
  this.form.controls['umId']?.setValue(produs?.umId);
  this.form.controls['um']?.setValue(produs?.um);
  this.form.controls['isCategory']?.setValue(produs?.isCategory);
  this.form.controls['produsStocValoare']?.setValue(produs?.stoc);
  this.perCutieSet = produs?.perCutie;
  this.pretSet = produs?.pret;  
}

  private _filterStates(value: string): produseComandaDTO[] {
    const filterValue = value.toLowerCase();
    return this.produsToDisplay.filter(p => p.produsNume.toLowerCase().includes(filterValue));
  }

  saveChanges(){
    // Rows are found by object, not by id: rows not saved yet all have id null.
    const index = this.isEditMode ? this.selectedProdus.indexOf(this.editingRow!) : -1;
    if(index >= 0) this.selectedProdus[index]=this.form.value;
    else this.selectedProdus.push(this.form.value);
    this.editingRow = null;

    this.syncPriceForProduct(this.form.value.produsId, this.form.value.pretUm);

    if (this.table !== undefined){
      this.table.renderRows();
    }
    this.form.reset();
    this.produsAuto.clearSelection();
    this.furnizoriAuto.clearSelection();
    this.isEditMode = false;
  }

  onCantitateChange(event: any){
    var cantInt = Number(event.target.value??0) * 1000;
    var perCutieInt = Number(this.perCutieSet) * 1000 ;
    var cantDecimal = (Math.ceil(cantInt / perCutieInt) * perCutieInt) / 1000;
    var cutii = Math.ceil(cantInt / perCutieInt);
    var valoareDecimal = ((Math.ceil(cantInt / perCutieInt) * perCutieInt) * (Number(this.form.controls['pretUm'].value) * 100)) / 100000;
    var discount = this.form.controls['discount'].value??0;
    valoareDecimal = discount > 0 ? valoareDecimal - (valoareDecimal * discount / 100) : valoareDecimal;
    if(cantInt == null){
      this.form.controls['cutii']?.setValue('');
      this.form.controls['valoare']?.setValue('');
    }else{      
      this.form.controls['cantitate']?.setValue(cantDecimal);
      this.form.controls['cutii']?.setValue(cutii??0);
      this.form.controls['valoare']?.setValue(Math.round((valoareDecimal + Number.EPSILON) * 1000) / 1000);
    }
  }
  onPretChange(event: any){    
    const pret = this.form.controls['pretUm'].value??0;    
    const discount = this.form.controls['discount'].value??0;
    var val = Number(pret * this.form.controls['cantitate'].value);
    val = discount > 0 ? val - (val * discount / 100) : val;
    if(pret == ''){
      this.form.controls['valoare']?.setValue('');
    }
    else{
      this.form.controls['valoare']?.setValue(Math.round((val + Number.EPSILON) * 1000) / 1000);
    }
  }
  getTotalCost() {
    return this.selectedProdus.map(t => t.valoare).reduce((acc, value) => Number(acc) + Number(value), 0);
  }  
  getTotalBox() {
    return this.selectedProdus.map(t => t.cutii).reduce((acc, value) => Number(acc) + Number(value), 0);
  }
  remove(produs:any){
    const index = this.selectedProdus.indexOf(produs);
    if(index < 0) return;
    this.selectedProdus.splice(index, 1);
    if(produs === this.editingRow) this.clearForm();
    this.table.renderRows();
  }
  edit(produs:any){
    this.editingRow = produs;
    // Remove the 'isLivrat' property from produs
    delete produs.isLivrat;
    produs.produsStocValoare = produs.produsStocValoare;
    this.form.setValue(produs);
    this.produseService.getById(produs.produsId)
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe(produs=>{
      this.preselectedProdus = produs;
      this.perCutieSet = produs.perCutie;
      this.pretSet = produs.pret;
    });
    if(produs.furnizorId == null)this.preselectFurnizor = undefined;
    else{
      this.furnizorService.getById(produs.furnizorId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(furnizor=>{
        this.preselectFurnizor = furnizor;
      });      
    }
    this.isEditMode = true;
    this._cantitate.nativeElement.focus();    
  }
  clearForm(){
    this.form.reset();
    this.produsAuto.clearSelection();
    this.furnizoriAuto.clearSelection();
    this.isEditMode = false;
    this.editingRow = null;
  }
  selectUM(um: any){       
    this.form.get('um')?.setValue(um.source.triggerValue);
  }
  dropped(event: CdkDragDrop<any[]>){
    const previousIndex = this.selectedProdus.findIndex(produs => produs === event.item.data);
    moveItemInArray(this.selectedProdus, previousIndex, event.currentIndex);
    this.table.renderRows();
  }
  duplicate(produs: any){
    if(produs.isStoc === true){
      const totalExisting = this.selectedProdus
        .filter(p => p.produsId === produs.produsId && p.isStoc === true)
        .reduce((sum, p) => sum + Number(p.cantitate), 0);
      const needed = totalExisting + Number(produs.cantitate);
      if(needed > produs.produsStocValoare){
        alert(`Stoc insuficient! Stoc disponibil: ${produs.produsStocValoare}, necesar: ${needed}`);
        return;
      }
    }
    const clone = { ...produs, id: null, oferteProdusId: null };
    const index = this.selectedProdus.indexOf(produs);
    this.selectedProdus.splice(index + 1, 0, clone);
    this.table.renderRows();
  }

  private syncPriceForProduct(produsId: number, pretUm: number){
    this.selectedProdus.forEach(p => {
      if(p.produsId === produsId && p.isCategory !== true){
        p.pretUm = pretUm;
        const base = pretUm * p.cantitate;
        const discount = p.discount ?? 0;
        p.valoare = Math.round(((discount > 0 ? base - (base * discount / 100) : base) + Number.EPSILON) * 1000) / 1000;
      }
    });
  }

  changeDiscountAll(discoutAll: HTMLInputElement){    
    this.selectedProdus.forEach(p=> {p.discount = Number(discoutAll.value), p.valoare = (p.pretUm * p.cantitate) - ((p.pretUm * p.cantitate) * Number(discoutAll.value) / 100)});    
  }

}
