import { Component, DestroyRef, EventEmitter, inject, Input, OnInit, Output, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { furnizoriDTO } from 'src/app/nomenclatoare/furnizori/furnizori-item/furnizori.model';
import { FurnizoriService } from 'src/app/nomenclatoare/furnizori/furnizori.service';
import { produseDTO } from 'src/app/nomenclatoare/produse/produse-item/produse.model';
import { ProduseService } from 'src/app/nomenclatoare/produse/produse.service';
import { UMService } from 'src/app/nomenclatoare/um/um.service';
import { produseNirDTO } from '../nir-item/nir.model';
import { umDTO } from 'src/app/nomenclatoare/um/um-item/um.model';
import { NumericValueType, RxwebValidators } from '@rxweb/reactive-form-validators';
import { MatTable } from '@angular/material/table';
import { ProduseAutocompleteComponent } from 'src/app/nomenclatoare/produse/produse-autocomplete/produse-autocomplete.component';
import { FurnizoriAutocompleteComponent } from 'src/app/nomenclatoare/furnizori/furnizori-autocomplete/furnizori-autocomplete.component';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';

@Component({
    selector: 'app-nir-produse-autocomplete',
    templateUrl: './nir-produse-autocomplete.component.html',
    styleUrls: ['./nir-produse-autocomplete.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class NirProduseAutocompleteComponent implements OnInit {
  @Input() preselectedProdus:produseDTO|undefined;
  @Input() preselectFurnizor:furnizoriDTO|undefined;
  @Input() selectedProdus: produseNirDTO[];
  @Output() onOptionSelected: EventEmitter<string> = new EventEmitter<string>();
  @ViewChild(MatTable) table!: MatTable<any>;
  @ViewChild(ProduseAutocompleteComponent) produsAuto!: ProduseAutocompleteComponent;
  @ViewChild(FurnizoriAutocompleteComponent) furnizoriAuto!: FurnizoriAutocompleteComponent;

  public form!: FormGroup;
  produsCtrl: FormControl = new FormControl();
  public furnizorFormGroup!: FormGroup;  
  columnsToDisplay = ['codProdus', 'produsNume', 'furnizorNume', 'cantitate', 'um', 'actions']
  produsToDisplay: produseNirDTO[];
  umList: umDTO[]=[];
  isEditMode: boolean=false;
  /** The table row currently loaded in the form (null when adding a new row). */
  private editedRow: produseNirDTO | null = null;

  private destroyRef = inject(DestroyRef);
  constructor(private formBuilder:FormBuilder, 
    private produseService: ProduseService, private umService: UMService, private furnizorService: FurnizoriService) { 
    this.selectedProdus = [];
    this.produsToDisplay = [];    
  }

  ngOnInit(): void {
    this.form = this.formBuilder.group({
      furnizorId:[null, {validators:[Validators.required]}],
      furnizorNume:'',
      produsId:[null, {validators:[Validators.required]}],
      produsNume:'',
      codProdus:'',
      umId:[null, {validators:[Validators.required]}],
      um:'',
      cantitate:[null, {validators:[RxwebValidators.numeric({ acceptValue: NumericValueType.Both, allowDecimal: true }), RxwebValidators.required()]} ],
      id:null, nirId:null, sort:null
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
    this.form.get('produsId')?.setValue(produs?.id);
    this.form.get('produsNume')?.setValue(produs?.nume);
    this.form.get('codProdus')?.setValue(produs?.cod);
  }

  saveChanges(){
    // The row being edited is found by reference: unsaved rows all have id null, so matching on id would
    // overwrite (or, before, duplicate) the wrong row.
    const index = this.isEditMode && this.editedRow ? this.selectedProdus.indexOf(this.editedRow) : -1;
    if (index >= 0) this.selectedProdus[index] = this.form.value;
    else this.selectedProdus.push(this.form.value);
    if (this.table !== undefined){
      this.table.renderRows();
    }
    this.clearForm();
  }

  remove(produs:produseNirDTO){
    // By reference, not by id: unsaved rows all have id null, so findIndex on id removed the first unsaved row.
    const index = this.selectedProdus.indexOf(produs);
    if (index < 0) return;
    this.selectedProdus.splice(index, 1);
    this.table.renderRows();
    // Saving after removing the row being edited would add it back as a new row.
    if (this.editedRow === produs) this.clearForm();
  }

  edit(produs:produseNirDTO){
    this.editedRow = produs;
    // Remove the 'isLivrat' property from produs
    //delete produs.isLivrat;
    //produs.produsStocValoare = produs.produsStocValoare;
    this.form.setValue(produs);
    this.produseService.getById(produs.produsId)
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe(produs=>{
      this.preselectedProdus = produs;
      //this.perCutieSet = produs.perCutie;
      //this.pretSet = produs.pret;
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
    //this._cantitate.nativeElement.focus();    
  }

  clearForm(){
    this.form.reset();
    this.produsAuto.clearSelection();
    this.furnizoriAuto.clearSelection();
    this.isEditMode = false;
    this.editedRow = null;
  }

  selectUM(um: any){       
    this.form.get('um')?.setValue(um.source.triggerValue);
  }
  
  dropped(event: CdkDragDrop<any[]>){
    const previousIndex = this.selectedProdus.findIndex(produs => produs === event.item.data);
    moveItemInArray(this.selectedProdus, previousIndex, event.currentIndex);
    this.table.renderRows();
  }
}
