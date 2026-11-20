import { AfterViewInit, Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatAutocompleteSelectedEvent, MatAutocompleteTrigger } from '@angular/material/autocomplete';
import { MatDialog } from '@angular/material/dialog';
import { DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subscription } from 'rxjs';
import { map, startWith } from 'rxjs/operators';
import { ArhitectiCreateDialogComponent } from '../arhitecti-item/arhitecti-create-dialog/arhitecti-create-dialog.component';
import { arhitectiDTO } from '../arhitecti-item/arhitecti.model';
import { ArhitectiService } from '../arhitecti.service';

@Component({
    selector: 'app-arhitecti-autocomplete',
    templateUrl: './arhitecti-autocomplete.component.html',
    styleUrls: ['./arhitecti-autocomplete.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class ArhitectiAutocompleteComponent implements OnInit, OnChanges, AfterViewInit, OnDestroy {

  arhitecti: arhitectiDTO[];
  private destroyRef = inject(DestroyRef);
  constructor(private arhitectiService: ArhitectiService, public dialog: MatDialog) { 
    this.arhitecti = [];
    
    this.selectedArhitect = new Observable<arhitectiDTO[]>();
    this.selectedArhitect = this.arhitectCtrl.valueChanges
      .pipe(
        startWith(''),
        map(c => c ? this._filterStates(c) : this.arhitecti.slice())
      );
  }

  @ViewChild(MatAutocompleteTrigger) 
  trigger!: MatAutocompleteTrigger;

  arhitectCtrl: FormControl = new FormControl();
  selectedArhitect: Observable<arhitectiDTO[]>;

  @Input()
  preselectArhitect: arhitectiDTO | undefined;

  @Output()
  onOptionSelected: EventEmitter<string> = new EventEmitter<string>();
  
  subscription: Subscription | undefined;
  dataFromDialog : any;
  ngOnInit(): void {
    this.loadArhitectList();
  }

  // The parent may load the preselected value after this component's list has loaded.
  ngOnChanges(): void {
    if (this.preselectArhitect != undefined)
      this.arhitectCtrl.setValue(this.preselectArhitect);
  }

  loadArhitectList(){
    this.arhitectiService.getAll()
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe(arhitecti=>{
      this.arhitecti = arhitecti;
      this.arhitectCtrl.setValue(this.preselectArhitect);
    });    
  }

  optionSelected(event: MatAutocompleteSelectedEvent){    
    this.preselectArhitect = event.option.value;
    this.onOptionSelected.emit(event.option.value);
  }
  
  private _filterStates(value: string): arhitectiDTO[] {
    const filterValue = (typeof value === 'string' ? value.toLowerCase() : value);
    return this.arhitecti.filter(p => p.nume.toLowerCase().includes(filterValue));
  }

  displayFn(arhitect: arhitectiDTO): string {
    return arhitect && arhitect.nume ? arhitect.nume : '';
  }

  ngAfterViewInit() {
    this._subscribeToClosingActions();
  }

  ngOnDestroy() {
    if (this.subscription && !this.subscription.closed) {
      this.subscription.unsubscribe();
    }
  }

  private _subscribeToClosingActions(): void {
    if (this.subscription && !this.subscription.closed) {
      this.subscription.unsubscribe();
    }

    this.subscription = this.trigger.panelClosingActions
      .subscribe(e => {
        setTimeout(() => {
          if (!e || !e.source) {
            if(this.preselectArhitect == undefined)//daca nu are nimic selectat, scrisul este sters
              this.arhitectCtrl.setValue(null);
            if(this.arhitectCtrl.value == '') //daca scrisul este gol atunci trimit ca nimic selectat
              this.onOptionSelected.emit(undefined);
          }
        }, 0);
      },
      err => this._subscribeToClosingActions(),
      () => this._subscribeToClosingActions());
  }

  public clearSelection(){
    this.arhitectCtrl.setValue(null);
  }

  addArhitectDialog(){
    const dialogRef = this.dialog.open(ArhitectiCreateDialogComponent,      
      { data:{editId:0}, width: '800px', height: '600px' });

      dialogRef.afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((data) => {      
        if (data.clicked === 'submit') {
          this.dataFromDialog = data.form;
          this.dataFromDialog.id = data.id;
          this.arhitectCtrl.setValue(this.dataFromDialog);
          this.preselectArhitect = this.dataFromDialog;
          this.onOptionSelected.emit(this.dataFromDialog);
        }
      });
  }
  editArhitectDialog(){
    const dialogRef = this.dialog.open(ArhitectiCreateDialogComponent,      
      { data:{arhitect: this.preselectArhitect, editId: this.preselectArhitect?.id??0}, width: '800px', height: '600px' });

      dialogRef.afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((data) => {      
        if (data.clicked === 'submit') {
          this.dataFromDialog = data.form;
          this.dataFromDialog.id = data.id;
          this.arhitectCtrl.setValue(this.dataFromDialog);
          this.preselectArhitect = this.dataFromDialog;
          this.onOptionSelected.emit(this.dataFromDialog);
        }
      });

  }

}
